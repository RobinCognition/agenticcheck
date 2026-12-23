import { load } from 'cheerio';
import { available, isHtml, normalizeUrl, resultLabel, shopDomain } from './http.js';

export const bots = ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Google-Extended', 'PerplexityBot', 'ClaudeBot', 'Bingbot'];

export function parseRobots(body = '') {
  const groups = [];
  const sitemaps = [];
  let group;
  let rulesStarted = false;
  for (const line of body.split(/\r?\n/)) {
    const match = line.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!match) continue;
    const [, rawKey, value] = match;
    const key = rawKey.toLowerCase();
    if (key === 'sitemap' && value) sitemaps.push(value);
    if (key === 'user-agent' && value) {
      if (!group || rulesStarted) {
        group = { agents: [], rules: [] };
        groups.push(group);
        rulesStarted = false;
      }
      group.agents.push(value.toLowerCase());
    } else if (group && ['allow', 'disallow'].includes(key)) {
      rulesStarted = true;
      if (value.startsWith('/') && value.length <= 1024 && group.rules.length < 1000) {
        group.rules.push({ allow: key === 'allow', value });
      }
    }
  }
  return { groups, sitemaps };
}

const octets = (value) => encodeURI(value).replace(/%25([a-fA-F0-9]{2})/g, (_, hex) => {
  const char = String.fromCharCode(parseInt(hex, 16));
  return /[a-z\d._~-]/i.test(char) ? char : '%' + hex.toUpperCase();
});

export function botAccess(groups, bot, paths) {
  const relevant = groups.filter(({ agents }) => agents.includes(bot.toLowerCase()));
  const rules = (relevant.length ? relevant : groups.filter(({ agents }) => agents.includes('*'))).flatMap((group) => group.rules);
  return paths.every((path) => {
    const candidates = rules.flatMap(({ allow, value }) => {
      const anchored = value.endsWith('$');
      const pattern = octets(anchored ? value.slice(0, -1) : value);
      // Match a bounded glob in linear time per segment, without regex backtracking.
      const parts = pattern.split('*');
      if (!path.startsWith(parts[0])) return [];
      let offset = parts[0].length;
      const end = anchored ? parts.pop() : null;
      if (anchored && end === undefined) return [];
      if (anchored && !parts.length) {
        return path === end ? [{ allow, size: pattern.length }] : [];
      }
      const limit = anchored ? path.length - end.length : path.length;
      if (offset > limit || (anchored && !path.endsWith(end))) return [];
      for (const part of parts.slice(1)) {
        const found = path.indexOf(part, offset);
        if (found < 0 || found + part.length > limit) return [];
        offset = found + part.length;
      }
      return [{ allow, size: pattern.length }];
    });
    candidates.sort((a, b) => b.size - a.size || Number(b.allow) - Number(a.allow));
    return candidates[0]?.allow ?? true;
  });
}

const platformSignals = [
  ['Shopware 6', /shopware\s*6|shopware-storefront|\/bundles\/(?:shopware)?storefront\/|data-listing-pagination/i],
  ['Shopware 5', /shopware\s*5|\/themes\/Frontend\/|shopware\.php|shopware5/i],
  ['WooCommerce', /woocommerce|wc-ajax|wp-content\/plugins\/woocommerce/i],
  ['Shopify', /cdn\.shopify\.com|myshopify\.com|shopify-section|x-shopify|x-shopid/i],
  ['JTL-Shop', /jtl-shop|\/templates\/(?:NOVA|Evo)\/|jtlshop/i],
  ['Magento/Adobe Commerce', /Magento[_ /-]|mage\/cookies|mage-cache-storage|x-magento|Adobe Commerce/i],
  ['Oxid', /oxid eshop|oxid-esales|\/out\/(?:flow|azure)\/|oxid\.css/i],
  ['Gambio', /gambio|\/templates\/Honeygrid\/|\/templates\/Malibu\//i],
  ['PrestaShop', /prestashop|prestashop\.cart|\/modules\/ps_shoppingcart\//i],
];

const kind = (type, name) => [type].flat().some((value) => typeof value === 'string' &&
  value.replace(/^(?:https?:\/\/)?schema\.org[/#]/i, '') === name);
const present = (value) => typeof value === 'number' ? Number.isFinite(value) : typeof value === 'string' ? Boolean(value.trim()) :
  Array.isArray(value) ? value.some(present) : Boolean(value && typeof value === 'object' && Object.keys(value).length);

export function parsePage(result) {
  const $ = load(result?.body || '');
  const objects = [];
  const links = new Set();
  let malformed = 0;

  $('script[type]').each((_, el) => {
    if (($(el).attr('type') || '').trim().toLowerCase() !== 'application/ld+json') return;
    try {
      const stack = [JSON.parse($(el).text().trim().replace(/^\uFEFF/, ''))];
      while (stack.length) {
        const value = stack.pop();
        if (!value || typeof value !== 'object') continue;
        if (!Array.isArray(value)) objects.push(value);
        for (const nested of Object.values(value)) {
          if (nested && typeof nested === 'object') stack.push(nested);
        }
      }
    } catch {
      malformed++;
    }
  });
  $('a[href]').each((_, el) => links.add($(el).attr('href')));
  const og = {};
  for (const name of ['title', 'site_name', 'description', 'image', 'url', 'type']) {
    const value = $('meta[property="og:' + name + '"]').first().attr('content');
    if (value) og[name] = value;
  }
  return {
    title: $('title').first().text().trim(),
    description: $('meta[name="description" i]').first().attr('content') || '',
    canonical: $('link[rel="canonical" i]').first().attr('href') || '',
    og,
    platform: platformSignals.find(([, marker]) => marker.test((result?.body || '') + '\n' + JSON.stringify(result?.headers || {})))?.[0] || 'Unbekannt',
    objects,
    links: [...links],
    malformed,
  };
}

export function structuredData(home, page) {
  const all = [...(page?.objects || []), ...home.objects];
  const idMap = new Map();
  for (const node of all) {
    if (typeof node['@id'] === 'string') {
      idMap.set(node['@id'], { ...node, ...idMap.get(node['@id']) });
    }
  }
  const deref = (node) => typeof node === 'string' ? (idMap.get(node) || node) : node && typeof node === 'object' ?
    { ...idMap.get(node['@id']), ...node } : node;

  const products = (page || home).objects.filter((node) => kind(node['@type'], 'Product'));
  const candidates = products.map((product) => {
    const offers = [product.offers].flat().map(deref).flatMap((offer) => {
      if (!offer || typeof offer !== 'object') return [];
      return [offer, ...[offer.offers].flat().map(deref)].filter((item) => item && typeof item === 'object');
    });
    const name = present(product.name);
    return {
      name, description: present(product.description), image: present(product.image), sku: present(product.sku),
      gtin: ['gtin', 'gtin8', 'gtin12', 'gtin13', 'gtin14', 'ean'].some((key) => /^\d{8,14}$/.test(String(product[key] ?? '').trim()) &&
        [8, 12, 13, 14].includes(String(product[key]).trim().length)),
      mpn: present(product.mpn),
      brand: present(deref(product.brand)),
      offers: offers.length > 0,
      price: offers.some((offer) => [offer.price, offer.lowPrice, ...[offer.priceSpecification].flat().map((spec) => deref(spec)?.price)].some(present)),
      priceCurrency: offers.some((offer) => [offer.priceCurrency, ...[offer.priceSpecification].flat().map((spec) => deref(spec)?.priceCurrency)].some((c) => typeof c === 'string' && /^[A-Z]{3}$/.test(c))),
      availability: offers.some((offer) => present(offer.availability)),
      shippingDetails: offers.some((offer) => present(offer.shippingDetails)),
      hasMerchantReturnPolicy: offers.some((offer) => present(offer.hasMerchantReturnPolicy)),
      aggregateRating: present(product.aggregateRating),
    };
  });
  candidates.sort((a, b) => Object.values(b).filter(Boolean).length - Object.values(a).filter(Boolean).length);

  return {
    organization: all.some((node) => kind(node['@type'], 'Organization') || kind(node['@type'], 'OnlineStore')),
    website: all.some((node) => kind(node['@type'], 'WebSite')),
    searchAction: all.some((node) => kind(node['@type'], 'WebSite') && [node.potentialAction].flat().some((action) => kind(deref(action)?.['@type'], 'SearchAction'))),
    product: candidates[0] || null,
    productCount: products.length,
    malformed: home.malformed + (page?.malformed || 0),
  };
}

export function sitemapEntries(result, base) {
  if (!available(result) || isHtml(result)) return null;
  const $ = load(result.body, { xml: true });
  const root = $('urlset, sitemapindex').first();
  if (!root.length) return null;
  const type = root[0].name === 'urlset' ? 'url' : 'sitemap';
  return { type, urls: root.children(type).children('loc').map((_, el) => $(el).text().trim()).get()
    .slice(0, 2000).flatMap((url) => sameShop(url, base) || []) };
}

export function sameShop(raw, base) {
  try {
    const candidate = normalizeUrl(raw, base);
    return shopDomain(candidate) === shopDomain(base) ? candidate : null;
  } catch {
    return null;
  }
}

export function pickProduct(urls, base) {
  const nonProduct = /\/(?:blog|magazin|magazine|journal|news|presse|hilfe|service|legal|impressum|kontakt)(?:\/|[._-]|$)/i;
  const exclusions = /gift-?cards?|gutschein|voucher|liefergarantie|weihnacht|versand|faq|impressum|datenschutz|(?:^|[/_-])agb(?:[/_.-]|$)|kontakt|blog|magazin|karriere/i;
  const candidates = urls.flatMap((raw) => {
    const url = sameShop(String(raw), base);
    return url && !nonProduct.test(url.pathname) && !exclusions.test(url.pathname) ? [url] : [];
  });
  const strong = /\/(?:product|products|produkt|produkte|artikel|detail|product_info|product-detail)\/[^/]+/i;
  const weak = /\/[^/]+(?:-\d{3,}|-[a-f0-9]{6,}|_(?:sw|p)\d+)(?:\.html?)?\/?$/i;
  return candidates.find((url) => strong.test(url.pathname)) ||
    candidates.find((url) => weak.test(url.pathname) ||
      /\/[^/]+[-_][^/]+\.htm$/i.test(url.pathname) &&
      !/compinfo|impressum|imprint|privacy|datenschutz|kontakt|contact|faq/i.test(url.pathname));
}

export const endpointGroups = {
  llms: ['/llms.txt', '/.well-known/llms.txt', '/llms-full.txt'],
  ucp: ['/.well-known/ucp', '/.well-known/ucp.json'],
  acp: ['/.well-known/acp', '/.well-known/acp.json'],
  mcp: ['/.well-known/mcp.json', '/mcp'],
  plugin: ['/.well-known/ai-plugin.json'],
};

export function endpointEvidence(kind, result) {
  if (!available(result) || isHtml(result) || !result.body?.trim()) return false;
  if (kind === 'llms') {
    return !/^\s*(?:[<[{]|(?:404|not found|forbidden|seite nicht gefunden)\b)/i.test(result.body) &&
      /^#\s+\S/m.test(result.body) && (/\[[^\]\n]+\]\([^)]+\)/.test(result.body) || /^>\s+\S/m.test(result.body));
  }
  try {
    const doc = JSON.parse(result.body);
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return false;
    if (kind === 'ucp') return Boolean(doc.ucp && typeof doc.ucp.version === 'string' && doc.ucp.version && (doc.ucp.services || doc.ucp.capabilities));
    if (kind === 'acp') {
      const profile = doc.acp ?? doc;
      return typeof profile.version === 'string' && Boolean(profile.version) &&
        Boolean(profile.checkout_sessions || profile.checkoutSessions || profile.endpoints?.checkout);
    }
    if (kind === 'mcp') {
      const profile = doc.mcp ?? doc.result ?? doc;
      return typeof profile.protocolVersion === 'string' && Boolean(profile.protocolVersion) && Boolean(profile.serverInfo || profile.capabilities);
    }
    return typeof doc.schema_version === 'string' && Boolean(doc.name_for_model && doc.api?.url);
  } catch {
    return false;
  }
}

export function endpointReport(kind, path, result) {
  const verified = endpointEvidence(kind, result);
  return {
    path, status: result.status, verified,
    detail: available(result) && !verified ? isHtml(result) ? 'HTML statt erwarteter Datei (mögliche Soft-404)' :
      'HTTP 200, aber kein erkennbares Format' : resultLabel(result),
  };
}
