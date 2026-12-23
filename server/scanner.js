import { randomUUID } from 'node:crypto';
import { available, isHtml, normalizeUrl, readPublic, resultLabel, ScanInputError, shopDomain } from './http.js';
import { botAccess, bots, endpointGroups, endpointReport, parsePage, parseRobots, pickProduct, sameShop, sitemapEntries, structuredData } from './audit.js';
import { scoreAudit } from './score.js';

export class ShopUnavailable extends Error {}

const asPath = (url) => url.pathname + url.search;
const blocked = (result) => [403, 429].includes(result?.status) ||
  result?.headers?.['cf-mitigated'] === 'challenge' ||
  /<title[^>]*>\s*(?:just a moment|einen moment bitte|attention required!?)(?:[^<]*)<\/title>|cf-browser-verification|\/cdn-cgi\/challenge-platform\//i.test(result?.body || '');
const usableHtml = (result) => available(result) && isHtml(result) && Boolean(result.body?.trim()) && !blocked(result);
const blockedNotice = (result) => 'Zugriff eingeschränkt (HTTP ' + result.status + '): Der Shop lehnt die automatische Abfrage ab oder begrenzt sie. Das ist kein Beleg für fehlende KI-Readiness. Für eine Prüfung ist ggf. eine Freigabe des Shops nötig.';
const shortName = (home, domain) => {
  const title = home.title.split(/\s+[-|–—]\s+|:/)[0];
  const label = domain.split('.')[0].replaceAll('-', ' ');
  return [home.og.site_name, title].map((value) => value?.replace(/\s+/g, ' ').trim()).find((value) => value && value.length <= 32) ||
    label.charAt(0).toUpperCase() + label.slice(1) || domain;
};

export async function scanShop({ url, productUrl } = {}, read = readPublic) {
  const input = normalizeUrl(url);
  const supplied = productUrl === undefined || typeof productUrl === 'string' && !productUrl.trim() ? null :
    normalizeUrl(productUrl, typeof productUrl === 'string' && productUrl.trim().startsWith('/') ? input : undefined);
  if (supplied && shopDomain(supplied) !== shopDomain(input)) {
    throw new ScanInputError('Bitte eine Produkt-URL derselben Shop-Domain eingeben.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 29000);
  try {
    const homeResult = await read(input, { signal: controller.signal });
    if (blocked(homeResult)) throw new ShopUnavailable(blockedNotice(homeResult));
    if (!usableHtml(homeResult)) {
      throw new ShopUnavailable('Die Shop-Seite konnte nicht als HTML geprüft werden (' +
        (available(homeResult) ? 'keine HTML-Seite' : resultLabel(homeResult)) + '). Bitte prüfen Sie die URL oder versuchen Sie es später erneut.');
    }
    const base = new URL(homeResult.url);
    if (supplied && shopDomain(supplied) !== shopDomain(base)) {
      throw new ScanInputError('Der Shop leitet auf eine andere Domain weiter. Bitte geben Sie die finale Shop- und Produkt-URL ein.');
    }
    const home = parsePage(homeResult);
    const domain = shopDomain(base);
    const get = (url) => read(url, { domain, signal: controller.signal });
    const robotsPromise = get(new URL('/robots.txt', base));
    const endpointsPromise = Promise.all(Object.entries(endpointGroups).map(async ([kind, paths]) =>
      [kind, await Promise.all(paths.map(async (path) => endpointReport(kind, path, await get(new URL(path, base)))))]));
    const explicitProduct = supplied && new URL(supplied.pathname + supplied.search, base);
    const homepageProduct = !explicitProduct && pickProduct(home.links, base);
    const firstProduct = explicitProduct || homepageProduct;
    const productPromise = firstProduct ? (String(firstProduct) === String(base) ? Promise.resolve(homeResult) : get(firstProduct)) : Promise.resolve(null);
    const commonSitemap = Promise.all(['/sitemap.xml', '/sitemap_index.xml'].map((path) => get(new URL(path, base))));

    const robotResult = await robotsPromise;
    const robotFile = available(robotResult) && !isHtml(robotResult) &&
      (!robotResult.body.trim() || /^\s*(?:#|(?:user-agent|sitemap)\s*:)/im.test(robotResult.body));
    const parsedRobots = parseRobots(robotFile ? robotResult.body : '');
    const sitemapCandidates = [...new Set(parsedRobots.sitemaps.flatMap((raw) => sameShop(raw, base) || []).map(String))].slice(0, 3)
      .filter((url) => !['/sitemap.xml', '/sitemap_index.xml'].includes(new URL(url).pathname) || new URL(url).search);
    const sitemapResults = [...await Promise.all(sitemapCandidates.map(get)), ...await commonSitemap];
    const sitemapPages = sitemapResults.flatMap((result) => {
      const entry = sitemapEntries(result, base);
      return entry ? [{ ...entry, source: result.url }] : [];
    });
    let productResult = await productPromise;
    let productPage = usableHtml(productResult) ? productResult === homeResult ? home : parsePage(productResult) : null;
    if (!explicitProduct && (!productPage || !structuredData(productPage).product)) {
      const preferProducts = (urls) => urls.sort((a, b) => Number(/product|produkt|artikel/i.test(b.pathname)) - Number(/product|produkt|artikel/i.test(a.pathname)));
      const indexes = preferProducts(sitemapPages.filter((page) => page.type === 'sitemap').flatMap((page) => page.urls));
      const nested = await Promise.all(indexes.slice(0, 4).map(async (url) => sitemapEntries(await get(url), base)));
      const urls = [...sitemapPages, ...nested].filter((page) => page?.type === 'url').flatMap((page) => page.urls);
      const candidate = pickProduct(urls.filter((url) => String(url) !== String(firstProduct)), base);
      if (candidate) {
        const alternative = await get(candidate);
        if (usableHtml(alternative) || !productResult) {
          productResult = alternative;
          productPage = usableHtml(alternative) ? parsePage(alternative) : null;
        }
      }
      if (!productResult && structuredData(home).product) {
        productResult = homeResult;
        productPage = home;
      }
    }
    const paths = [...new Set([asPath(base), ...(productPage ? [asPath(new URL(productResult.url))] : [])])];
    const mode = robotFile ? 'read' : [404, 410].includes(robotResult.status) ? 'missing' : 'unknown';
    const robots = {
      status: mode, detail: resultLabel(robotResult), paths,
      sitemaps: parsedRobots.sitemaps.slice(0, 10),
      bots: bots.map((name) => ({ name, status: mode === 'unknown' ? 'unknown' :
        botAccess(parsedRobots.groups, name, paths) ? 'allowed' : 'blocked' })),
    };
    const endpoints = Object.fromEntries(await endpointsPromise);
    const schema = structuredData(home, productPage === home ? undefined : productPage);
    const product = productResult ? { url: productResult.url, verified: Boolean(productPage), detail: blocked(productResult) ? 'Automatischer Zugriff eingeschränkt' : resultLabel(productResult) } : null;
    const sitemap = sitemapPages[0]?.source || null;
    const { title, description, canonical, og } = home;
    return {
      id: randomUUID(), scannedAt: new Date().toISOString(), url: String(base), domain,
      shopName: shortName(home, domain),
      platform: home.platform === 'Unbekannt' && productPage ? productPage.platform : home.platform,
      metadata: { title, description, canonical, og, product, robots, endpoints, sitemap, schema },
      ...scoreAudit({ robots, endpoints, sitemap, schema, home, url: base, product }),
    };
  } finally {
    clearTimeout(timer);
  }
}
