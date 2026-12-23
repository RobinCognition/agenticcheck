const definitions = [
  ['crawler', 'KI-Crawler & llms.txt', 25],
  ['protocol', 'Agentic-Protokolle', 25],
  ['schema', 'Produktdaten & Schema.org', 35],
  ['technical', 'Technisches Fundament', 15],
];

export function scoreAudit({ robots, endpoints, sitemap, schema, home, url, product }) {
  const categories = definitions.map(([id, title, max]) => ({ id, title, max, score: 0 }));
  const findings = [];
  const add = (category, title, ok, points, detail, recommendation, important = false, earned) => {
    const score = earned ?? (ok ? points : 0);
    categories.find(({ id }) => id === category).score += score;
    findings.push({ category, title, status: ok ? 'passed' : important ? 'critical' : 'warning', detail, recommendation: ok ? '' : recommendation, score, max: points });
  };

  const allowed = robots.bots.filter((bot) => bot.status === 'allowed').length;
  const botPoints = [4, 2, 0, 3, 2, 2, 2];
  const crawlerPoints = robots.bots.reduce((total, bot, i) => total + (bot.status === 'allowed' ? botPoints[i] : 0), 0);
  const blocked = robots.bots.filter((bot) => bot.status === 'blocked').map(({ name }) => name);
  const robotsDetail = robots.status === 'missing' ? 'Keine robots.txt (HTTP 404/410); auf den geprüften Pfaden wurde keine Einschränkung gefunden.' :
    robots.status === 'unknown' ? robots.detail + '; die Zugriffsregeln konnten nicht bewertet werden.' :
      blocked.length ? 'Auf mindestens einer Stichprobenseite gesperrt: ' + blocked.join(', ') + '.' : 'Keine Sperre auf den geprüften Pfaden gefunden.';
  add('crawler', 'Zugriff für KI- und Such-Crawler', crawlerPoints === 15, 15, robotsDetail,
    'robots.txt für Start- und Produktseite prüfen. Gewünschte Such-Crawler freigeben; Trainings-Crawler getrennt entscheiden.', blocked.some((name) => name === 'OAI-SearchBot' || name === 'Google-Extended'), crawlerPoints);
  if (allowed !== 7 && crawlerPoints === 15) {
    add('crawler', 'GPTBot (Training)', false, 0, robotsDetail, 'Die Freigabe von Trainings-Crawlern ist optional und beeinflusst den Score nicht.');
  }
  add('crawler', 'llms.txt', endpoints.llms.some((item) => item.verified), 10,
    'Stichprobe auf drei öffentlichen Pfaden; reine HTML-Antworten zählen nicht.',
    'Eine llms.txt mit dem Shopnamen und Links zu Sortiment, Versand und Rückgabe bereitstellen.');

  for (const [key, name, points, recommendation] of [
    ['ucp', 'UCP-Profil', 10, 'Die UCP-Unterstützung Ihrer Plattform und ein öffentliches Profil prüfen.'],
    ['acp', 'ACP-Hinweis', 8, 'ACP-Anbindung und Teilnahmebedingungen prüfen; ein Privat-Endpunkt muss nicht veröffentlicht werden.'],
    ['mcp', 'MCP-Hinweis', 7, 'Bei Bedarf ein dokumentiertes MCP-Angebot für den Produktkatalog prüfen.'],
    ['plugin', 'KI-Plugin-Manifest (optional)', 0, 'Kein Handlungsbedarf: Das optionale Manifest fließt nicht in den Score ein.'],
  ]) {
    const files = endpoints[key];
    add('protocol', name, files.some((item) => item.verified), points,
      files.map((item) => item.path + ': ' + item.detail).join(' · '), recommendation);
  }

  const field = (title, ok, points, recommendation, critical = false) => add('schema', title, ok, points,
    ok ? 'In den geprüften JSON-LD-Daten gefunden.' : 'In den geprüften JSON-LD-Daten nicht nachgewiesen.',
    recommendation, critical);
  field('Organization / OnlineStore', schema.organization, 2, 'Organization- oder OnlineStore-Daten auf der Startseite ergänzen.');
  field('WebSite', schema.website, 1, 'WebSite mit Name und offizieller Shop-URL auszeichnen.');
  field('SearchAction', schema.searchAction, 0, 'Optional: Die interne Suche mit SearchAction beschreiben (kein Score-Abzug).');
  const p = schema.product;
  add('schema', 'Product in JSON-LD', !!p, 6, p ? 'Mindestens ein Product-Objekt in der Stichprobe gefunden.' :
    product?.verified ? 'Auf der Produktstichprobe wurde kein Product-Objekt gefunden.' : 'Keine auswertbare Produktseite; Produktdaten sind nicht zuverlässig beurteilbar.',
    product?.verified ? 'Auf jeder Produktdetailseite ein Product-Objekt veröffentlichen.' : 'Eine konkrete Produkt-URL aus demselben Shop angeben und erneut prüfen.', Boolean(product?.verified));
  if (p) {
    for (const [key, title, points, recommendation, critical] of [
      ['name', 'Produktname', 1, 'Product.name mit dem sichtbaren Produktnamen befüllen.'],
      ['description', 'Produktbeschreibung', 1, 'Eine individuelle Product.description ausgeben.'],
      ['image', 'Produktbild', 1, 'Einen öffentlich abrufbaren Bild-Link über Product.image angeben.'],
      ['sku', 'Artikelnummer (SKU)', 1, 'Die shopinterne Artikelnummer als Product.sku hinterlegen.'],
      ['gtin', 'GTIN / EAN', 5, 'Die Hersteller-GTIN je Variante ergänzen, sofern vergeben. Eine MPN ist kein GTIN-Ersatz.', true],
      ['mpn', 'Hersteller-Artikelnummer (MPN)', 0, 'Bei vorhandener MPN diese zusätzlich auszeichnen (kein Score-Abzug).'],
      ['brand', 'Marke', 2, 'Die Marke über Product.brand hinterlegen.'],
      ['offers', 'Angebot (Offer)', 2, 'Ein Offer oder AggregateOffer am Product ausgeben.', true],
      ['price', 'Preis', 3, 'Den aktuellen Preis im Offer ausgeben.', true],
      ['priceCurrency', 'Währung', 2, 'Offer.priceCurrency als ISO-Code ausgeben, z. B. EUR oder CHF.'],
      ['availability', 'Verfügbarkeit', 3, 'Den Bestand als Offer.availability auszeichnen.'],
      ['shippingDetails', 'Versanddetails', 2, 'Die Versandbedingungen als Offer.shippingDetails auszeichnen.'],
      ['hasMerchantReturnPolicy', 'Rückgabebedingungen', 2, 'Eine MerchantReturnPolicy im Offer verknüpfen.'],
      ['aggregateRating', 'Bewertungen', 1, 'AggregateRating nur bei echten und sichtbaren Bewertungen ergänzen.'],
    ]) field(title, p[key], points, recommendation, critical);
  }
  if (schema.malformed) {
    add('schema', 'Fehlerhafte JSON-LD-Blöcke', false, 0, schema.malformed + ' Block/Blöcke konnten nicht gelesen werden.',
      'JSON-LD-Syntax prüfen und fehlerhafte Skriptblöcke korrigieren.');
  }

  add('technical', 'Startseite öffentlich erreichbar', true, 4, 'HTML-Startseite erfolgreich abgerufen.', '');
  add('technical', 'Verschlüsselung (HTTPS)', url.protocol === 'https:', 3, url.protocol === 'https:' ? 'Finale URL nutzt HTTPS.' : 'Finale URL nutzt HTTP.',
    'HTTPS erzwingen und HTTP-Anfragen auf HTTPS umleiten.', true);
  add('technical', 'XML-Sitemap', !!sitemap, 4, sitemap ? 'Sitemap gefunden: ' + sitemap : 'Keine verwertbare XML-Sitemap auf den geprüften Pfaden.',
    'Eine XML-Sitemap der öffentlich indexierbaren URLs erzeugen und in robots.txt referenzieren.');
  fieldMeta('Meta-Beschreibung', home.description, 'Eine eindeutige Beschreibung der Startseite hinterlegen.');
  fieldMeta('Canonical', home.canonical, 'Die kanonische Startseiten-URL auszeichnen.');
  fieldMeta('Open Graph', home.og.title, 'Open Graph mit einem eindeutigen og:title ergänzen.');
  add('technical', 'Produktstichprobe abrufbar', !!product?.verified, 1, product?.detail || 'Keine Produktseite erkannt.',
    'Eine erreichbare Produktdetailseite in Sitemap und interner Navigation verlinken.');
  function fieldMeta(title, value, recommendation) {
    add('technical', title, Boolean(value), 1, value ? 'Auf der Startseite gefunden.' : 'Auf der Startseite nicht gefunden.', recommendation);
  }

  const score = categories.reduce((total, category) => total + category.score, 0);
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : score >= 50 ? 'E' : 'F';
  const nextSteps = findings.filter((finding) => finding.status !== 'passed' && finding.max > 0).sort((a, b) =>
    Number(b.status === 'critical') - Number(a.status === 'critical') || (b.max - b.score) - (a.max - a.score)).slice(0, 3);
  return { score, grade, categories, findings, nextSteps };
}
