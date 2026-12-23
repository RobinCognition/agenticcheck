import test from 'node:test';
import assert from 'node:assert/strict';
import { findStyle } from '../server/styleFinder.js';
import { ScanInputError } from '../server/http.js';
import { shopLinks } from '../server/shopLinks.js';

test('interprets German winter business prompt and returns outfit and ranked shops within budget', () => {
  const result = findStyle({ prompt: 'Minimalistisches Business-Casual-Outfit für den Winter, unter 250 €, schwarze Stiefel, beste Preis-Leistung.' });
  assert.equal(result.analysis.season, 'Winter');
  assert.equal(result.analysis.occasion, 'Büro / Business');
  assert.equal(result.analysis.budget, 250);
  assert.ok(result.analysis.palette.includes('Schwarz'));
  assert.ok(result.analysis.priorities.includes('preis-leistung'));
  assert.ok(result.items.some(({ name }) => name === 'Stiefel'));
  assert.equal(result.total, result.items.reduce((sum, { price }) => sum + price, 0));
  assert.ok(result.total <= 250);
  assert.equal(result.shops.length, 5);
  assert.ok(result.shops.every((shop, i, shops) => i === 0 || shop.match <= shops[i - 1].match));
  assert.ok(result.shops.every(({ url }) => new URL(url).protocol === 'https:'));
});

test('handles prompts without known tags or budget, and tight budgets honestly', () => {
  const noTags = findStyle({ prompt: 'Etwas Neues' });
  assert.deepEqual(noTags.analysis.styles, ['basics', 'alltag']);
  assert.equal(noTags.analysis.budget, null);
  const tight = findStyle({ prompt: 'Wandern mit Regenjacke, Outdoor bis 99,50 €', budget: 100 });
  assert.equal(tight.analysis.budget, 99.5);
  assert.ok(tight.items.some(({ name }) => name === 'Regenjacke'));
  assert.ok(tight.items.some(({ name }) => name === 'Wanderschuhe'));
  const short = findStyle({ prompt: 'Business im Winter', budget: 50 });
  assert.ok(short.total > 50);
});

test('rejects empty or invalid request fields', () => {
  for (const input of [{}, { prompt: '   ' }, { prompt: 'Casual', budget: 30 }, { prompt: 'Casual', occasion: 'invalid' },
    { prompt: 'Casual', gender: [] }, { prompt: 'Casual', priorities: ['not-supported'] }, { prompt: 'Casual', country: 'GB' }]) {
    assert.throws(() => findStyle(input), ScanInputError);
  }
});

test('localizes search destinations for Austria and Switzerland where available', () => {
  for (const country of ['AT', 'CH']) {
    const result = findStyle({ prompt: 'Minimalistisches Business-Casual-Outfit für den Winter', country });
    assert.equal(result.analysis.country, country);
    const zalando = result.shops.find((shop) => shop.name === 'Zalando');
    assert.ok(zalando, 'Zalando should be present in the curated recommendations');
    assert.equal(zalando.domain, 'zalando.' + country.toLowerCase());
    assert.equal(new URL(zalando.searchUrl).hostname, 'www.' + zalando.domain);
    assert.ok(new URL(zalando.searchUrl).searchParams.get('q'));
  }
});

test('keeps canonical scan URL and ranking separate from affiliate links', () => {
  const prompt = 'Minimalistisches Business-Casual-Outfit für den Winter, unter 250 €';
  const baseline = findStyle({ prompt });
  const [first] = baseline.shops;
  const trackedUrl = 'https://partner.example/shop?id=42';
  const tracked = findStyle({ prompt }, { [first.domain]: trackedUrl });
  assert.deepEqual(tracked.shops.map(({ url, match }) => [url, match]), baseline.shops.map(({ url, match }) => [url, match]));
  assert.equal(tracked.shops[0].shopUrl, trackedUrl);
  assert.equal(tracked.shops[0].isAffiliate, true);
  assert.equal(tracked.shops[0].isSearchAffiliate, false);
  assert.equal(first.shopUrl, first.url);
  assert.equal(first.isAffiliate, false);
});

test('wraps an encoded shop search only with valid explicit tracking templates', () => {
  const shop = { domain: 'zalando.at', url: 'https://www.zalando.at/' };
  const result = shopLinks(shop, 'Schuhe & Mäntel', { 'zalando.at': {
    shopUrl: 'javascript:alert(1)', searchUrlTemplate: 'https://partner.example/click?destination={destination}',
  } });
  assert.equal(result.shopUrl, shop.url);
  assert.equal(result.isAffiliate, false);
  assert.equal(result.isSearchAffiliate, true);
  const destination = new URL(new URL(result.searchUrl).searchParams.get('destination'));
  assert.equal(destination.hostname, 'www.zalando.at');
  assert.equal(destination.searchParams.get('q'), 'Schuhe & Mäntel');
  assert.equal(shopLinks(shop, 'Jeans', { 'zalando.at': { searchUrlTemplate: 'https://partner.example/' } }).isSearchAffiliate, false);
  assert.equal(shopLinks({ domain: 'shop.example', url: 'https://shop.example/' }, 'Hemd').searchViaWeb, true);
});

test('prioritizes streetwear cues and makes a branded key piece fit a tight budget honestly', () => {
  const result = findStyle({ prompt: 'Cleanes Streetwear-Outfit wie auf TikTok, baggy cargo oder Jeans, boxy Hoodie wie Carhartt oder Stüssy, Nike Dunks oder Campus, Budget ca 150 Euro' });
  assert.equal(result.analysis.budget, 150);
  assert.equal(result.tightBrandBudget, true);
  assert.deepEqual(result.items.map(({ name }) => name), ['Boxy-Hoodie', 'Baggy-Cargohose', 'Nike Dunk']);
  assert.ok(result.items[2].price >= 90);
  assert.ok(result.shops.some(({ name }) => ['SNIPES', 'BSTN', 'ASOS', 'DefShop'].includes(name)));
  assert.ok(['SNIPES', 'BSTN', 'ASOS', 'DefShop', 'Carhartt WIP'].includes(result.shops[0].name));
  assert.ok(new Set(result.shops.map(({ match }) => match)).size > 1);
  assert.ok(result.shops.every(({ match }) => match < 99));
  assert.ok(result.shops.some(({ searchQuery }) => /Cargo|Boxy|Nike Dunk/.test(searchQuery)));
});
