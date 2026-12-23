import { affiliateLinks } from './affiliateConfig.js';

const searchPaths = {
  'aboutyou.de': '/suche?term={query}',
  'aboutyou.at': '/suche?term={query}',
  'aboutyou.ch': '/suche?term={query}',
  'armedangels.com': '/de-de/search?q={query}',
  'asos.com': '/de/search/?q={query}',
  'bergfreunde.de': '/suche/?searchparam={query}',
  'berg-freunde.at': '/suche/?searchparam={query}',
  'berg-freunde.ch': '/suche/?searchparam={query}',
  'breuninger.com': 'suche/?q={query}',
  'bstn.com': '/de_de/catalogsearch/result/?q={query}',
  'carhartt-wip.com': '/de-de/search?q={query}',
  'decathlon.de': '/search?Ntt={query}',
  'decathlon.at': '/search?Ntt={query}',
  'def-shop.com': '/search?q={query}',
  'hessnatur.com': 'search?text={query}',
  'marc-o-polo.com': 'search?q={query}',
  'snocks.com': '/search?q={query}',
  'snipes.com': '/search?q={query}',
  'vinted.de': '/catalog?search_text={query}',
  'vinted.at': '/catalog?search_text={query}',
  'zalando.at': '/katalog/?q={query}',
  'zalando.ch': '/katalog/?q={query}',
  'zalando.de': '/katalog/?q={query}',
};

function httpsLink(value) {
  if (typeof value !== 'string') return null;
  try {
    const target = new URL(value);
    return target.protocol === 'https:' && !target.username && !target.password ? target.href : null;
  } catch {
    return null;
  }
}

export function shopLinks(shop, query, entries = affiliateLinks) {
  const config = Object.hasOwn(entries, shop.domain) ? entries[shop.domain] : undefined;
  const trackedShop = httpsLink(typeof config === 'string' ? config : config?.shopUrl);
  const path = searchPaths[shop.domain];
  const shopSearch = path ? new URL(path.replace('{query}', encodeURIComponent(query)), shop.url).href : null;
  const webSearch = new URL('https://www.google.com/search');
  webSearch.searchParams.set('q', 'site:' + shop.domain + ' ' + query);
  const template = config?.searchUrlTemplate;
  const trackedSearch = typeof template === 'string' && shopSearch && template.includes('{destination}') ?
    httpsLink(template.replaceAll('{destination}', encodeURIComponent(shopSearch))) : null;
  return {
    shopUrl: trackedShop || shop.url,
    isAffiliate: Boolean(trackedShop),
    searchUrl: trackedSearch || shopSearch || webSearch.href,
    isSearchAffiliate: Boolean(trackedSearch),
    searchViaWeb: !shopSearch,
  };
}
