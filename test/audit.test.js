import test from 'node:test';
import assert from 'node:assert/strict';
import { botAccess, endpointEvidence, parseRobots, parsePage, pickProduct, structuredData } from '../server/audit.js';
import { normalizeUrl, publicAddress, ScanInputError } from '../server/http.js';
import { scanShop, ShopUnavailable } from '../server/scanner.js';

const html = (body, url = 'https://shop.de/') => ({ body, url, headers: { 'content-type': 'text/html' }, status: 200 });
const plain = (body, url = 'https://shop.de/') => ({ body, url, headers: { 'content-type': 'text/plain' }, status: 200 });
const missing = (url) => ({ body: '', url, status: 404 });
const product = '<script type="application/ld+json">{"@graph":[{"@type":"Product","name":"Test","description":"Testtext","image":"https://shop.de/img.jpg","sku":"42","gtin13":"1234567890128","brand":{"@type":"Brand","name":"Test"},"offers":{"@id":"#offer"},"aggregateRating":{"ratingValue":5}},{"@type":"Offer","@id":"#offer","price":0,"priceCurrency":"EUR","availability":"https://schema.org/InStock","shippingDetails":{"@type":"OfferShippingDetails"},"hasMerchantReturnPolicy":{"@type":"MerchantReturnPolicy"}}]}</script>';

test('checks only public HTTP(S) URLs and addresses, not private or special destinations', () => {
  assert.equal(normalizeUrl('shop.de').href, 'https://shop.de/');
  assert.equal(normalizeUrl('/produkte/test', 'https://shop.de').href, 'https://shop.de/produkte/test');
  for (const url of ['', 'http://127.1', 'http://169.254.169.254', 'http://[::ffff:127.0.0.1]', 'http://shop.de:8765', 'https://name:pass@shop.de', 'ftp://shop.de']) {
    assert.throws(() => normalizeUrl(url), ScanInputError);
  }
  assert.equal(publicAddress('192.168.1.1'), false);
  assert.equal(publicAddress('8.8.8.8'), true);
});

test('honors exact robot groups, wildcard paths, end anchors and allow ties', () => {
  const robots = parseRobots('User-agent: *\nDisallow: /\nUser-agent: OAI-SearchBot\nDisallow: /p/*\nAllow: /p/open$\nDisallow: /p/open$\nSitemap: https://shop.de/sitemap.xml');
  assert.equal(botAccess(robots.groups, 'OAI-SearchBot', ['/', '/p/open']), true);
  assert.equal(botAccess(robots.groups, 'OAI-SearchBot', ['/p/open?x=1']), false);
  assert.equal(botAccess(robots.groups, 'GPTBot', ['/']), false);
  assert.equal(botAccess([], 'GPTBot', ['/']), true);
  assert.deepEqual(robots.sitemaps, ['https://shop.de/sitemap.xml']);
});

test('accepts expected file signatures and rejects HTML soft 404 and generic JSON', () => {
  assert.equal(endpointEvidence('llms', plain('# Testshop\n> Sortiment und Service')), true);
  assert.equal(endpointEvidence('ucp', plain('{"ucp":{"version":"2026-01-11","services":{}}}')), true);
  assert.equal(endpointEvidence('acp', plain('{"acp":{"version":"1","checkout_sessions":"/checkout_sessions"}}')), true);
  assert.equal(endpointEvidence('mcp', plain('{"result":{"protocolVersion":"2025-06-18","serverInfo":{"name":"Test"}}}')), true);
  assert.equal(endpointEvidence('llms', html('<h1>Seite nicht gefunden</h1>')), false);
  assert.equal(endpointEvidence('ucp', plain('{"error":"not found"}')), false);
  assert.equal(endpointEvidence('mcp', missing('https://shop.de/mcp')), false);
});

test('extracts linked offers, schema fields and malformed blocks without throwing', () => {
  const home = parsePage(html('<title>Shop</title><script type="application/ld+json">[{"@type":"Organization"},{"@type":"WebSite","potentialAction":{"@type":"SearchAction"}}]</script><script type="application/ld+json">{</script>'));
  const data = structuredData(home, parsePage(html(product)));
  assert.equal(home.title, 'Shop');
  assert.equal(data.malformed, 1);
  assert.equal(data.organization && data.website && data.searchAction, true);
  assert.equal(data.product.gtin && data.product.price && data.product.shippingDetails && data.product.hasMerchantReturnPolicy, true);
  assert.equal(structuredData(parsePage(html(''))).product, null);
});

test('discovers product in sitemap and computes auditable category scores', async () => {
  const res = await scanShop({ url: 'shop.de' }, async (url) => {
    switch (url.pathname) {
      case '/': return html('<title>Testshop</title><meta name="description" content="Shop"><meta property="og:title" content="Testshop"><link rel="canonical" href="https://shop.de/"><script src="https://cdn.shopify.com/a.js"></script><script type="application/ld+json">[{"@type":"Organization"},{"@type":"WebSite"}]</script>');
      case '/robots.txt': return plain('User-agent: *\nAllow: /');
      case '/sitemap.xml': return plain('<urlset><url><loc>https://shop.de/products/test</loc></url></urlset>', url.href);
      case '/products/test': return html(product, url.href);
      case '/llms.txt': return plain('# Testshop\n> Sortiment');
      case '/.well-known/ucp': return plain('{"ucp":{"version":"1","services":{}}}');
      case '/.well-known/acp': return plain('{"acp":{"version":"1","checkout_sessions":"/checkout_sessions"}}');
      case '/mcp': return plain('{"protocolVersion":"1","capabilities":{}}');
      default: return missing(url.href);
    }
  });
  assert.equal(res.shopName, 'Testshop');
  assert.equal(res.platform, 'Shopify');
  assert.equal(res.metadata.product.url, 'https://shop.de/products/test');
  assert.deepEqual(res.categories.map(({ score }) => score), [25, 25, 35, 15]);
  assert.equal(res.score, 100);
  assert.equal(res.grade, 'A');
  assert.deepEqual(res.nextSteps, []);
});

test('handles empty, forbidden and invalid product inputs without fabricated results', async () => {
  const read = async (url) => url.pathname === '/' ? html('<title>Leerer Shop</title>') : missing(url.href);
  const res = await scanShop({ url: 'shop.de' }, read);
  assert.equal(res.metadata.product, null);
  assert.equal(res.platform, 'Unbekannt');
  assert.equal(res.metadata.schema.product, null);
  assert.equal(res.metadata.robots.status, 'missing');
  assert.equal(pickProduct(['/de/compinfo-imprint.html', '/de/compinfo_imprint.htm', '/blog/matterhorn-ultraks-trail-2015/', '/p/leichtwanderschuhe/'], new URL('https://shop.de/')), undefined);
  assert.equal(pickProduct(['/products/snocks-giftcard', '/products/gutschein', '/keine-weihnachtsliefergarantie-2026/', '/products/wildling-voucher', '/products/t-shirt'], new URL('https://shop.de/')).pathname, '/products/t-shirt');
  assert.ok(res.nextSteps.length > 0);
  await assert.rejects(scanShop({ url: 'shop.de' }, async () => ({ status: 403 })), ShopUnavailable);
  await assert.rejects(scanShop({ url: 'shop.de', productUrl: 'anders.de/produkt' }, read), ScanInputError);
});

test('explains 403, 429 and HTTP 200 challenge pages without scoring them', async () => {
  for (const result of [{ status: 403 }, { status: 429 }, html('<title>Einen Moment bitte…</title><script src="/cdn-cgi/challenge-platform/test"></script>')]) {
    await assert.rejects(scanShop({ url: 'shop.de' }, async () => result), (error) =>
      error instanceof ShopUnavailable && error.message.includes('HTTP ' + result.status) && error.message.includes('kein Beleg'));
  }
});

test('uses compact shop names from metadata, a title segment or the domain', async () => {
  for (const [head, expected] of [
    ['<title>Irrelevant</title><meta property="og:site_name" content="Shop AG">', 'Shop AG'],
    ['<title>Der Laden – Langer Werbetext</title>', 'Der Laden'],
    ['<title>Dieser Seitentitel ist deutlich zu lang für den Bericht</title>', 'Shop'],
  ]) {
    const scan = await scanShop({ url: 'shop.de' }, async (url) => url.pathname === '/' ? html(head) : missing(url.href));
    assert.equal(scan.shopName, expected);
  }
});
