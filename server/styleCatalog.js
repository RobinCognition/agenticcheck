const rows = [
  ['ARMEDANGELS','www.armedangels.com','€€',8.8,'nachhaltig minimalistisch basics streetwear alltag','Bio- und Recyclingmaterialien; viele kombinierbare Basics','Basics und Denim sind oft teurer als bei Modeketten.',[35,190],'dach'],
  ['UNIQLO','www.uniqlo.com/de/de/','€',9.2,'minimalistisch basics business alltag reise sportlich','Schlichte Schnitte; funktionale Baselayer','Filial- und Lieferangebot unterscheiden sich nach Land.',[15,150],''],
  ['SNOCKS','snocks.com','€',8.8,'basics sportlich alltag reise','Socken und Unterwäsche; Mehrfachpacks','Keine vollständige Garderobe.',[12,70],'dach'],
  ['Zalando','www.zalando.de','€€',8.6,'streetwear minimalistisch business elegant outdoor sportlich basics alltag abend reise','Große Marken- und Größenauswahl','Konditionen können bei Partnerangeboten abweichen.',[20,250],'dach schnell'],
  ['ABOUT YOU','www.aboutyou.de','€€',8.4,'streetwear business elegant sportlich basics alltag abend','Großes Sortiment; leicht nach Stil filterbar','Preise und Größen variieren je Marke.',[20,240],'dach schnell'],
  ['Breuninger','www.breuninger.com/de/','€€€',7.7,'business elegant premium minimalistisch abend','Designer- und Anlassmode; Häuser in DACH','Viele Stücke liegen im Premiumsegment.',[60,550],'dach premium'],
  ['Bergfreunde','www.bergfreunde.de','€€',8.9,'outdoor sportlich reise','Technische Outdoor-Marken; Filter für Einsatz und Wetter','Funktionskleidung kann bei Premium-Marken teuer werden.',[25,350],'dach'],
  ['hessnatur','www.hessnatur.com/de/','€€€',8.1,'nachhaltig minimalistisch basics alltag business','Naturfasern; schlichte langlebige Kombinationen','Preisniveau höher; Pflegehinweise beachten.',[35,320],'dach'],
  ['COS','www.cos.com','€€€',7.9,'minimalistisch business elegant premium alltag abend','Reduzierte Silhouetten; strukturierte Stoffe','Weniger Optionen im niedrigen Preisbereich.',[35,350],'premium'],
  ['Massimo Dutti','www.massimodutti.com/de/','€€€',7.8,'minimalistisch business elegant premium abend','Gedeckte Farben; moderne Schneideroptik','Schuhe und Mäntel können das Budget stark beanspruchen.',[35,350],'premium'],
  ['Peek & Cloppenburg','www.peek-cloppenburg.de','€€',8.3,'business elegant basics abend alltag','Anzüge und Anlassmode vieler Marken; Filialen','Markenpreise und Filialangebote unterscheiden sich.',[30,360],'dach'],
  ['BESTSECRET','www.bestsecret.com','€€',8.5,'premium business elegant streetwear alltag abend','Outlet-Auswahl etablierter Marken','Mitgliedschaft erforderlich; Größen und Bestand wechseln.',[30,320],'dach premium'],
  ['momox fashion','www.momoxfashion.com/de/','€',9.0,'vintage nachhaltig business elegant streetwear basics alltag','Secondhand-Sortiment in vielen Marken und Größen','Einzelstücke; Größen und Zustand jeweils prüfen.',[8,140],'dach'],
  ['STRAUSS','www.strauss.com/de/de/','€€',8.6,'outdoor sportlich basics alltag','Robuste Arbeits- und Funktionskleidung','Auswahl stärker funktional als modisch.',[20,160],'dach'],
  ['DECATHLON','www.decathlon.de','€',9.4,'outdoor sportlich basics reise alltag','Preiswerte Eigenmarken; viele Funktionsschichten','Wenig formelle Mode; Marktplatzkonditionen beachten.',[8,130],'dach schnell'],
  ['ARKET','www.arket.com','€€',8.1,'minimalistisch basics business alltag reise','Nordische Palette; gut kombinierbare Basics','Lieferland und Rücksendekosten im Shop prüfen.',[20,290],''],
  ["Marc O’Polo",'www.marc-o-polo.com/de-de/','€€',8.0,'minimalistisch basics business alltag reise','Gehobene Basics; entspannte Schnitte','Reguläre Preise höher als bei Basics-Ketten.',[35,320],'dach'],
  ['DRYKORN','drykorn.com/de/','€€€',7.7,'business elegant premium minimalistisch abend','Modernes Tailoring und klare Silhouetten','Wenig Angebote für kleine Budgets.',[45,390],'dach premium'],
  ['CLOSED','www.closed.com','€€€',7.6,'premium minimalistisch business basics alltag','Premium-Denim und hochwertige Casual-Teile','Hohe Einstiegspreise bei Denim und Outerwear.',[65,480],'dach premium'],
  ['Carhartt WIP','www.carhartt-wip.com','€€',8.2,'streetwear vintage basics alltag cargo boxy carhartt','Workwear-Silhouetten; robuste Hosen und Jacken','Bei Basics teurer als Modeketten.',[30,230],''],
  ['Vinted','www.vinted.de','€',8.8,'vintage nachhaltig streetwear elegant basics alltag','Secondhand; viele seltene Stücke und niedrige Einstiegspreise','Privatverkäufe: Rückgabe und Versand individuell prüfen.',[5,120],'dach'],
  ['SportScheck','www.sportscheck.com','€€',8.3,'outdoor sportlich basics reise','Markenauswahl für Sport und Outdoor','Versandbedingungen je Angebot prüfen.',[20,320],'dach'],
  ['SNIPES','www.snipes.com','€€',8.5,'streetwear sneaker nike campus cargo alltag','Streetwear, Sneaker und Filialen im DACH-Raum','Beliebte Modelle und Größen sind nicht immer verfügbar.',[25,160],'dach'],
  ['BSTN','www.bstn.com/de_de/','€€€',8.1,'streetwear sneaker nike campus stussy premium','Sneaker und ausgewählte Streetwear-Marken','Limitierte Modelle können ausverkauft sein.',[35,220],'dach premium'],
  ['ASOS','www.asos.com/de/','€€',8.3,'streetwear sneaker cargo boxy nike basics alltag','Breite Auswahl an Oversize-Schnitten und Sneakern','Passform, Versand und Rückgabe je Angebot prüfen.',[20,145],''],
  ['DefShop','www.def-shop.com','€€',8.6,'streetwear sneaker cargo boxy alltag','Lockere Schnitte und Urbanwear in mehreren Preislagen','Bei Markenartikeln variieren Größen und Preise.',[25,140],'dach'],
];

const regionalUrls = {
  'aboutyou.de': { AT: 'www.aboutyou.at', CH: 'www.aboutyou.ch' },
  'bergfreunde.de': { AT: 'www.berg-freunde.at', CH: 'www.berg-freunde.ch' },
  'breuninger.com': { AT: 'www.breuninger.com/at/', CH: 'www.breuninger.com/ch/' },
  'decathlon.de': { AT: 'www.decathlon.at', CH: 'www.decathlon.ch/de/' },
  'hessnatur.com': { AT: 'www.hessnatur.com/at/', CH: 'www.hessnatur.com/ch/' },
  'marc-o-polo.com': { AT: 'www.marc-o-polo.com/de-at/', CH: 'www.marc-o-polo.com/de-ch/' },
  'peek-cloppenburg.de': { AT: 'www.peek-cloppenburg.at' },
  'strauss.com': { AT: 'www.strauss.com/at/de/', CH: 'www.strauss.com/ch/de/' },
  'vinted.de': { AT: 'www.vinted.at' },
  'zalando.de': { AT: 'www.zalando.at', CH: 'www.zalando.ch' },
};

export function localShop(shop, country) {
  const address = regionalUrls[shop.domain]?.[country];
  if (!address) return shop;
  const url = new URL('https://' + address);
  return { ...shop, url: url.href, domain: url.hostname.replace(/^www\./, '') };
}

export const catalog = rows.map(([name, address, tier, value, tags, strength, caveat, range, traits]) => {
  const url = new URL('https://' + address);
  const features = traits.split(' ');
  return {
    name, url: url.href, domain: url.hostname.replace(/^www\./, ''), tier, value, tags: tags.split(' '), strength, caveat, range,
    dach: features.includes('dach'), fast: features.includes('schnell'), premium: features.includes('premium'),
    delivery: features.includes('schnell') ? 'Abholung oder kurze Lieferfenster können je Standort und Artikel möglich sein; im Checkout verifizieren.' :
      'Lieferzeit, Rücksendekosten und Verfügbarkeit je Land im Shop prüfen.',
  };
});
