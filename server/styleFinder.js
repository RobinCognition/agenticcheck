import { catalog, localShop } from './styleCatalog.js';
import { ScanInputError } from './http.js';
import { shopLinks } from './shopLinks.js';

const styles = {
  streetwear: /streetwear|oversiz|baggy|boxy|cargo|urban|hoodie|carhartt|stuessy|stussy|dunks?|campus|sneaker|jordan|\bnike\b/,
  minimalistisch: /minimalis|clean|scandi|schlicht|capsule/,
  business: /business|buero|office|blazer|anzug|smart casual/,
  elegant: /elegan|abend|hochzeit|gala|festlich|kleid/,
  outdoor: /outdoor|wandern|wanderung|trekking|berge|hiking|regenjacke/,
  sportlich: /sport|running|training|fitness|joggen|funktional/,
  nachhaltig: /nachhalti|bio.baumwolle|fair produ|recycl/,
  vintage: /vintage|second.hand|gebraucht|thrift|retro/,
  basics: /basic|zeitlos|alltaeglich/,
  premium: /premium|designer|luxus|hochwertig/,
};
const occasions = {
  alltag: 'Alltag', business: 'Büro / Business', abend: 'Abend / Event', outdoor: 'Outdoor / Sport', reise: 'Reise',
};
const prioritiesList = ['preis-leistung', 'nachhaltig', 'schneller-versand', 'premium', 'lokal-dach'];
const seasons = { Winter: /winter|kalt|schnee/, Sommer: /sommer|heiss|hitze/, Herbst: /herbst|uebergang/, Frühling: /fruehling|fruehjahr/ };
const colors = {
  Schwarz: /schwarz/, Weiß: /weiss/, Grau: /grau/, Beige: /beige|sand/, Navy: /navy|marine/, Blau: /blau/,
  Oliv: /oliv/, Grün: /gruen/, Braun: /braun/, Rot: /rot|bordeaux/, Rosa: /rosa|pink/,
};
const fitLabels = {
  'Locker / Oversize': /oversiz|locker|baggy|boxy|relaxed/, 'Körpernah': /slim|eng anliegend|koerpernah/, 'Gerader Schnitt': /regular|straight|gerad(er|e|en)? schnitt/,
};
const norm = (value) => value.toLowerCase().replace(/[äöüß]/g, (char) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' })[char]);
const firstMatch = (rules, input) => Object.keys(rules).find((key) => rules[key].test(input));
const parts = {
  coat: ['Mantel', 'außen', 45, 180, /mantel/],
  jacket: ['Jacke', 'außen', 25, 135, /jacke|sakomantel/],
  rain: ['Regenjacke', 'außen', 25, 130, /regenjacke|hardshell/],
  blazer: ['Blazer', 'außen', 35, 140, /blazer|sakko/],
  shirt: ['Hemd', 'oben', 15, 65, /hemd/],
  blouse: ['Bluse', 'oben', 15, 65, /bluse/],
  tee: ['Schlichtes T-Shirt', 'oben', 8, 35, /t.?shirt/],
  knit: ['Feinstrickpullover', 'oben', 18, 95, /pullover|pulli|strick/],
  hoodie: ['Hoodie', 'oben', 15, 70, /hoodie|kapuzenpullover/],
  fleece: ['Fleece oder Funktionsoberteil', 'oben', 12, 65, /fleece|funktionsshirt/],
  suit: ['Anzug', 'komplett', 45, 210, /anzug/],
  dress: ['Kleid', 'komplett', 25, 140, /kleid/],
  cargo: ['Cargohose', 'unten', 23, 95, /cargo/],
  jeans: ['Jeans', 'unten', 20, 95, /jeans/],
  chinos: ['Chino', 'unten', 18, 75, /chino|stoffhose/],
  trail: ['Wanderhose', 'unten', 18, 85, /wanderhose/],
  sneakers: ['Sneaker', 'schuhe', 25, 105, /sneaker|dunks?|campus|jordan|\bnike\b/],
  loafers: ['Loafer', 'schuhe', 28, 130, /loafer|lederschuh/],
  boots: ['Stiefel', 'schuhe', 32, 150, /stiefel|boots/],
  hiking: ['Wanderschuhe', 'schuhe', 35, 150, /wanderschuh|trekkingschuh/],
  scarf: ['Schal', 'extra', 8, 45, /schal/],
  belt: ['Gürtel', 'extra', 8, 45, /guertel/],
};

function outfitFor(input, stylesFound, season, budget, priority, palette, requestedBrands, tightBrandBudget) {
  const outdoor = stylesFound.includes('outdoor');
  const dressy = stylesFound.includes('business') || stylesFound.includes('elegant');
  const street = stylesFound.includes('streetwear');
  const cold = season === 'Winter' || season === 'Herbst';
  const defaults = outdoor ? ['rain', 'fleece', 'trail', 'hiking'] : dressy ?
    [cold ? 'coat' : 'blazer', cold ? 'knit' : 'shirt', 'chinos', cold ? 'boots' : 'loafers'] :
    street ? [...(cold ? ['coat'] : []), 'hoodie', 'jeans', 'sneakers'] :
      [cold ? 'coat' : 'jacket', cold ? 'knit' : 'tee', 'jeans', 'sneakers'];
  const requested = Object.keys(parts).filter((key) => parts[key][4].test(input));
  if (requested.includes('rain') && requested.includes('jacket')) requested.splice(requested.indexOf('jacket'), 1);
  const onePiece = requested.some((key) => parts[key][1] === 'komplett');
  const slots = new Set();
  const chosen = [...requested, ...defaults, cold ? 'scarf' : 'belt'].filter((key) => {
    const slot = parts[key][1];
    if (slots.has(slot) || (onePiece && (slot === 'unten' || slot === 'oben' && !requested.includes('suit')))) return false;
    slots.add(slot);
    return true;
  }).slice(0, 5);
  const extraIndex = chosen.findIndex((key) => parts[key][1] === 'extra');
  if (budget && chosen.length > 3 && extraIndex >= 0 && !requested.includes(chosen[extraIndex])) chosen.splice(extraIndex, 1);
  const sneakerModel = /dunks?/.test(input) ? 'Nike Dunk' : /campus/.test(input) ? 'adidas Campus' : /jordan/.test(input) ? 'Air Jordan' : /\bnike\b/.test(input) ? 'Nike Sneaker' : '';
  const hoodieBrand = requestedBrands.includes('carhartt') ? 'Carhartt WIP' : requestedBrands.includes('stussy') ? 'Stüssy' : '';
  const keyPiece = tightBrandBudget ? (sneakerModel ? 'sneakers' : 'hoodie') : null;
  const options = chosen.map((key) => {
    const [base, slot, baseMin, baseMax] = parts[key];
    const branded = key === 'sneakers' ? sneakerModel : key === 'hoodie' ? hoodieBrand : '';
    const premiumItem = branded && (!tightBrandBudget || key === keyPiece);
    let name = base;
    if (key === 'cargo' && /baggy|weit|locker/.test(input)) name = 'Baggy-Cargohose';
    if (key === 'jeans' && /baggy/.test(input)) name = 'Baggy-Jeans';
    if (key === 'hoodie' && /boxy|oversiz/.test(input)) name = 'Boxy-Hoodie';
    if (premiumItem && key === 'sneakers') name = sneakerModel;
    if (premiumItem && key === 'hoodie') name += ' (' + hoodieBrand + ')';
    return { key, name, slot, min: premiumItem ? 90 : baseMin, max: premiumItem ? 130 : baseMax,
      affordableAlternative: tightBrandBudget && Boolean(branded) && !premiumItem };
  });
  const totalMin = options.reduce((sum, item) => sum + item.min, 0);
  const totalRange = options.reduce((sum, item) => sum + item.max - item.min, 0);
  const target = budget ? Math.min(0.85, Math.max(0, (budget - totalMin) / totalRange)) :
    priority.includes('premium') ? 0.7 : priority.includes('preis-leistung') ? 0.3 : 0.45;
  const items = options.map(({ key, name, slot, min, max, affordableAlternative }, i) => {
    const color = palette[i % palette.length];
    return { name, color, price: min + Math.floor(target * (max - min)), range: [min, max], key,
      note: affordableAlternative ? 'Als preiswertes Basic oder gebraucht suchen, statt ein zweites neues Markenteil einzuplanen.' :
        key === keyPiece ? 'Das neue Markenteil beansprucht den größten Teil des Budgets.' :
        slot === 'außen' ? 'Äußere Schicht, auf die Farben darunter abgestimmt.' : slot === 'schuhe' ?
        (outdoor ? 'Auf Profil, Passform und Gelände achten.' : 'Verbindet die Farbpalette mit dem Anlass.') :
        slot === 'extra' ? 'Rundet die Farbpalette ab.' : 'In ' + color + ' gut mit den übrigen Teilen kombinierbar.' };
  });
  return { items, total: items.reduce((sum, item) => sum + item.price, 0) };
}

export function findStyle(payload = {}, linkConfig) {
  const { prompt, budget, occasion, gender, priorities, country = 'DE' } = payload;
  if (typeof prompt !== 'string' || prompt.trim().length < 5 || prompt.length > 1000) {
    throw new ScanInputError('Bitte beschreiben Sie Ihren Wunschlook in 5 bis 1.000 Zeichen.');
  }
  if (budget !== undefined && (typeof budget !== 'number' || !Number.isFinite(budget) || budget < 50 || budget > 1500)) {
    throw new ScanInputError('Das Budget muss zwischen 50 und 1.500 € liegen.');
  }
  if (occasion !== undefined && (typeof occasion !== 'string' || !Object.hasOwn(occasions, occasion))) {
    throw new ScanInputError('Bitte wählen Sie einen unterstützten Anlass.');
  }
  if (gender !== undefined && !['unisex', 'damen', 'herren'].includes(gender)) {
    throw new ScanInputError('Bitte wählen Sie Damen, Herren oder Unisex.');
  }
  if (!['DE', 'AT', 'CH'].includes(country)) throw new ScanInputError('Bitte Deutschland, Österreich oder die Schweiz auswählen.');
  if (priorities !== undefined && (!Array.isArray(priorities) || priorities.length > 5 || priorities.some((value) => !prioritiesList.includes(value)))) {
    throw new ScanInputError('Die Auswahl enthält eine unbekannte Priorität.');
  }
  const input = norm(prompt);
  const priority = [...new Set([...(priorities || []), ...(Object.entries({
    'preis-leistung': /preis.?leistung|guenstig|preiswert|sparen|kleines budget/,
    nachhaltig: styles.nachhaltig, 'schneller-versand': /schnell.{0,10}versand|express|lieferung bis/,
    premium: styles.premium, 'lokal-dach': /dach|regional|lokal/,
  }).filter(([, rule]) => rule.test(input)).map(([key]) => key))])];
  const amount = input.match(/(?:unter|bis(?: zu)?|max(?:imal)?|budget(?: von|:)?|hoechstens)\s*(\d[\d., ]{0,9}?)\s*(?:€|eur(?:o)?\b)/)?.[1] ||
    input.match(/(\d[\d.,]{0,8})\s*(?:€|eur(?:o)?\b)/)?.[1];
  const textBudget = Number(amount?.replace(/[. ]/g, '').replace(',', '.')) || null;
  const budgetLimit = budget && textBudget ? Math.min(budget, textBudget) : budget || textBudget;
  const selectedOccasion = occasion || firstMatch({ business: styles.business, abend: styles.elegant, outdoor: /outdoor|sport|wander|trekking/, reise: /reise|urlaub|flug/ }, input) || 'alltag';
  const selectedGender = gender || (/\b(damen|frau|feminin)\b/.test(input) ? 'damen' : /\b(herren|mann|maskulin)\b/.test(input) ? 'herren' : 'unisex');
  const matches = Object.keys(styles).filter((key) => styles[key].test(input) &&
    (key !== 'minimalistisch' || !styles.streetwear.test(input) || /minimalis|scandi|schlicht|capsule/.test(input)));
  const styleTags = [...new Set([...matches, ...(selectedOccasion === 'alltag' ? [] : [selectedOccasion])])];
  if (!styleTags.length) styleTags.push('basics', 'alltag');
  const season = firstMatch(seasons, input) || null;
  const fit = firstMatch(fitLabels, input) || null;
  const selectedColors = Object.keys(colors).filter((key) => colors[key].test(input));
  const palette = [...new Set([...selectedColors, ...(styleTags.includes('outdoor') ? ['Oliv', 'Grau', 'Schwarz'] : ['Navy', 'Beige', 'Weiß'])])].slice(0, 4);
  const requestedBrands = Object.entries({
    nike: /dunks?|jordan|\bnike\b/, campus: /\bcampus\b/, carhartt: /carhartt/, stussy: /stuessy|stussy/,
  }).filter(([, pattern]) => pattern.test(input)).map(([brand]) => brand);
  const tightBrandBudget = Boolean(budgetLimit && budgetLimit <= 180 && requestedBrands.length);
  const outfit = outfitFor(input, styleTags, season, budgetLimit, priority, palette, requestedBrands, tightBrandBudget);
  const streetCues = [
    ...requestedBrands, ...(outfit.items.some((item) => item.key === 'sneakers') && styleTags.includes('streetwear') ? ['sneaker'] : []),
    ...(/cargo/.test(input) ? ['cargo'] : []), ...(/boxy/.test(input) ? ['boxy'] : []),
  ];
  const priceTarget = (budgetLimit ?? outfit.total) / outfit.items.length;
  const valueWeight = priority.includes('preis-leistung') ? 2.1 : 1.5;
  const maxScore = 35 + 39 + (streetCues.length ? 12 : 0) + 10 * valueWeight + (budgetLimit && priceTarget < 50 ? 8 : 2) +
    (priority.includes('nachhaltig') ? 9 : 0) + (priority.includes('schneller-versand') ? 6 : 0) +
    (priority.includes('lokal-dach') ? 5 : 0) + (priority.includes('premium') ? 7 : 0);

  const shops = catalog.map((shop) => {
    const matching = styleTags.filter((tag) => shop.tags.includes(tag) || tag === 'premium' && shop.premium);
    const fitScore = matching.length / styleTags.length;
    const canMeetPrice = priceTarget >= shop.range[0];
    let score = 35 + 39 * fitScore + valueWeight * shop.value;
    if (streetCues.length) score += 12 * streetCues.filter((cue) => shop.tags.includes(cue)).length / streetCues.length;
    score += canMeetPrice ? (budgetLimit && priceTarget < 50 && shop.tier === '€' ? 8 : 2) : -17;
    if (priority.includes('nachhaltig')) score += shop.tags.includes('nachhaltig') ? 9 : -3;
    if (priority.includes('schneller-versand') && shop.fast) score += 6;
    if (priority.includes('lokal-dach') && shop.dach) score += 5;
    if (priority.includes('premium') && shop.premium) score += 7;
    return { ...shop, rawScore: score,
      why: matching.length ? 'Passt zu ' + matching.join(', ') + '. ' + (canMeetPrice ? 'Typische Einstiegspreise passen zum Preisrahmen pro Teil.' : 'Einstiegspreise eher oberhalb des Budgets pro Teil.') :
        'Ergänzende Option für ' + occasions[selectedOccasion] + '. ' + (canMeetPrice ? 'Einzelteile im Preisrahmen möglich.' : 'Eher für ausgewählte Teile oder Angebote geeignet.') };
  }).sort((a, b) => b.rawScore - a.rawScore || b.value - a.value).slice(0, 5).map(({ rawScore, ...shop }) => {
    const localized = localShop(shop, country);
    const sneakerSpecialist = shop.tags.includes('sneaker') && requestedBrands.some((brand) => shop.tags.includes(brand) && ['nike', 'campus'].includes(brand));
    const preferredKeys = [
      sneakerSpecialist && 'sneakers', shop.tags.includes('boxy') && 'hoodie',
      shop.tags.includes('cargo') && 'cargo', shop.tags.includes('sneaker') && 'sneakers',
    ];
    const preferredItem = preferredKeys.map((key) => outfit.items.find((item) => item.key === key)).find(Boolean) || outfit.items[0];
    const searchQuery = preferredItem.name.split(' oder ')[0] + ' ' + preferredItem.color;
    return { ...localized, ...shopLinks(localized, searchQuery, linkConfig), searchQuery, match: Math.round(100 * rawScore / maxScore) };
  });

  return {
    analysis: { styles: styleTags, occasion: occasions[selectedOccasion], gender: selectedGender, season, fit, palette, budget: budgetLimit, country, priorities: priority },
    ...outfit,
    tightBrandBudget,
    shops,
    disclaimer: 'Redaktionelle Empfehlungen aus einem kuratierten Katalog. Preise, Versand und Bestand sind nicht live geprüft. Preis-Leistung (1–10) und Passung sind Orientierungswerte, keine Tests oder Kundenbewertungen.',
  };
}
