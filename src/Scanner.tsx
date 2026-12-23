import { ArrowRight, Check, ChevronDown, CircleAlert, Clipboard, Globe2, Layers3, LoaderCircle, Network, Printer, ScanLine, Search, ShoppingBag } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { date } from './api';
import { siteConfig } from './config/siteConfig';
import type { Finding, Scan } from './types';

const examples = [['SNOCKS', 'https://snocks.com'], ['Thomann', 'https://www.thomann.de'], ['Bergfreunde', 'https://www.bergfreunde.de']] as const;
const status = { critical: 'Kritisch', warning: 'Warnung', passed: 'Bestanden' } as const;
const glossary = [
  ['llms.txt', 'Eine freiwillige Textdatei, die KI-Diensten wichtige Seiten und Informationen über Ihren Shop zusammenfasst.'],
  ['GTIN / EAN', 'Eindeutige Handelsnummern, mit denen dasselbe Produkt in verschiedenen Shops erkannt werden kann.'],
  ['Schema.org', 'Ein einheitliches Format, mit dem Ihr Shop Angaben wie Preis und Verfügbarkeit für Programme verständlich auszeichnet.'],
  ['JSON-LD', 'Eine Schreibweise, mit der Ihr Shop diese strukturierten Angaben für Programme im Seitenquelltext hinterlegt.'],
  ['UCP / ACP / MCP', 'Technische Standards, über die KI-Assistenten je nach Anbieter Produktdaten abrufen oder einen Einkauf begleiten können.'],
];

export function Scanner({ url, setUrl, busy, error, scan, onScan, onContact, onOutreach }: {
  url: string; setUrl: (url: string) => void; busy: boolean; error: string; scan: Scan | null;
  onScan: (url: string, product?: string) => void; onContact: () => void; onOutreach?: () => void;
}) {
  const [product, setProduct] = useState('');
  const [advanced, setAdvanced] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    onScan(url, product.trim() || undefined);
  }
  return <>
    <section className="hero scanner-hero no-print">
      <div className="hero-ring" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div>
          <div className="eyebrow hero-label"><ScanLine size={15} /> KOSTENLOSER SHOP-CHECK · DACH</div>
          <h1>Kann KI die Produkte in <em>Ihrem Shop</em> verstehen?</h1>
          <p className="hero-copy">Prüfen Sie Ihre Shop-Adresse und erfahren Sie, welche Informationen für Dienste wie ChatGPT und Google verfügbar sind – und was Sie verbessern können.</p>
        </div>
        <form id="scan-form" className="card scanner-card" onSubmit={submit}>
          <div className="tile-icon"><Globe2 size={22} /></div>
          <h2>Shop prüfen</h2>
          <p>Öffentliche Shop-URL eingeben und einen konkreten Bericht erhalten.</p>
          <label htmlFor="shop-url">Shop-URL</label>
          <div className="input-icon"><Globe2 size={17}/><input id="shop-url" inputMode="url" autoCapitalize="none" required value={url} placeholder="z. B. ihr-shop.de" onChange={(event) => setUrl(event.target.value)} disabled={busy}/></div>
          <button type="submit" className="button primary wide" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <Search size={17} />}{busy ? 'Shop wird geprüft …' : 'Jetzt kostenlos prüfen'}{!busy && <ArrowRight size={16} />}</button>
          <button className="text-button option-button" type="button" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}><ChevronDown size={16} /> Produkt-URL hinzufügen <small>(optional)</small></button>
          {advanced && <><label className="sr-only" htmlFor="product-url">Produkt-URL</label><input id="product-url" inputMode="url" autoCapitalize="none" value={product} onChange={(event) => setProduct(event.target.value)} placeholder="https://ihr-shop.de/produkte/…" disabled={busy} /></>}
          <div className="examples"><span>Ausprobieren:</span>{examples.map(([name, example]) => <button className="chip" disabled={busy} type="button" key={name} onClick={() => { setProduct(''); onScan(example); }}>{name}</button>)}</div>
          {error && <p role="alert" className="alert"><CircleAlert size={16} />{error}</p>}
        </form>
      </div>
    </section>
    <div className="wrap signals no-print">
      {[{ icon: Network, title: 'Zugriff auf Ihren Shop', text: 'Welche Dienste dürfen Seiten lesen?' }, { icon: Layers3, title: 'Produktinformationen', text: 'Sind Preis und Bestand verständlich?' },
        { icon: ShoppingBag, title: 'Einkaufen mit KI', text: 'Gibt es technische Schnittstellen?' }].map(({ icon: Icon, title, text }) => <div key={title}><span className="tile-icon"><Icon size={20} /></span><div><strong>{title}</strong><small>{text}</small></div></div>)}
    </div>
    <section className="wrap report-area" id="scan-report" aria-live="polite">
      {busy && <div className="card empty no-print"><LoaderCircle size={24} className="spin" /><h2>Wir prüfen den Shop</h2><p>Startseite, robots.txt, Endpunkte und eine Produktstichprobe werden abgerufen. Das kann bis zu 30 Sekunden dauern.</p></div>}
      {!busy && scan && <Report scan={scan} onContact={onContact} onOutreach={onOutreach}/>}
    </section>
  </>;
}

function Report({ scan, onContact, onOutreach }: { scan: Scan; onContact: () => void; onOutreach?: () => void }) {
  const [filter, setFilter] = useState<Finding['status'] | 'all'>('all');
  const findings = scan.findings.filter((finding) => filter === 'all' || finding.status === filter);
  const access = { allowed: 'Erlaubt', blocked: 'Gesperrt', unknown: 'Unklar' };
  const sender = [siteConfig.senderName, siteConfig.senderCompany, siteConfig.contactEmail].filter(Boolean);
  const points = (finding: Finding) => finding.max ? finding.score + '/' + finding.max + ' Pkt.' : 'Ohne Wertung';
  return <article className="report">
    <header className="print-only print-brand"><strong>{siteConfig.name}</strong>{sender.length > 0 && <span>{sender.join(' · ')}</span>}</header>
    <div className="section-heading"><div><div className="eyebrow">IHR SHOP-BERICHT</div><h2>{scan.shopName}</h2><p>{scan.domain} · {date(scan.scannedAt)} · Plattform: <strong>{scan.platform}</strong></p></div>
      <div className="actions no-print"><button className="button primary" onClick={onContact}>15-Min.-Erstgespräch anfragen <ArrowRight size={17} /></button><button className="button secondary" onClick={() => window.print()}><Printer size={17} /> Als PDF drucken / speichern</button>{onOutreach && <button className="button secondary" onClick={onOutreach}><Clipboard size={17} /> In Akquise-Vorlagen öffnen</button>}</div></div>
    <div className="card score-card">
      <div className="gauge" style={{ background: 'conic-gradient(var(--brand) '+scan.score+'%, #e8ebf6 0)' }}><div><strong>{scan.score}</strong><span>/ 100 · Note {scan.grade}</span></div></div>
      <div className="categories">{scan.categories.map((category) => <div key={category.id}><div className="category-heading"><strong>{category.title}</strong><span>{category.score} / {category.max} Pkt.</span></div><progress value={category.score} max={category.max} aria-label={category.title}/></div>)}</div>
    </div>
    <p className="subtle report-note">Technische Momentaufnahme, kein Beleg für Aufnahme, Platzierung oder Checkout in einem KI-Shopping-Dienst. Private Integrationen sind nicht prüfbar. Google-Extended betrifft bestimmte KI-Nutzungen, nicht die Google-Suche.</p>
    <div className="card report-block"><h3>Was Sie als Nächstes tun können</h3>{scan.nextSteps.length ? <ol className="next-steps">{scan.nextSteps.map((step) => <li key={step.title}><strong>{step.title}</strong><p>{step.recommendation}</p></li>)}</ol> : <p><Check size={16} className="inline" /> Keine priorisierten Lücken in der Stichprobe.</p>}</div>
    <div className="card report-block">
      <h3>Details der Prüfung</h3>
      <dl className="glossary">{glossary.map(([term, explanation]) => <div key={term}><dt>{term}</dt><dd>{explanation}</dd></div>)}</dl>
      <p className="product-sample">Produktstichprobe: {scan.metadata.product ? <>{scan.metadata.product.url} ({scan.metadata.product.detail})</> : 'nicht gefunden'}</p>
      <div className="bot-list">{scan.metadata.robots.bots.map((bot) => <span className={'chip '+bot.status} key={bot.name}>{bot.name}: {access[bot.status]}</span>)}</div>
      <div className="examples no-print">{(['all', 'critical', 'warning', 'passed'] as const).map((key) => <button type="button" className={'chip '+(filter === key ? 'active' : '')} aria-pressed={filter === key} key={key} onClick={() => setFilter(key)}>{key === 'all' ? 'Alle' : status[key]}</button>)}</div>
      {!findings.length && <p className="no-print">Keine Befunde für diesen Filter.</p>}
      <div className="no-print">{findings.map((finding) => <details key={finding.title}><summary><span className={'status '+finding.status}>{status[finding.status]}</span><strong>{finding.title}</strong><span className="detail-points">{points(finding)}</span></summary><p>{finding.detail}</p>{finding.recommendation && <p><strong>Empfehlung: </strong>{finding.recommendation}</p>}</details>)}</div>
      <p className="print-only">Kritisch: {scan.findings.filter(({ status }) => status === 'critical').length} · Warnungen: {scan.findings.filter(({ status }) => status === 'warning').length} · Bestanden: {scan.findings.filter(({ status }) => status === 'passed').length}. Alle Einzelbefunde sind im Online-Bericht sichtbar.</p>
    </div>
    <footer className="print-only print-brand"><span>{siteConfig.name} · Technische Shop-Stichprobe</span>{siteConfig.contactEmail && <span>{siteConfig.contactEmail}</span>}</footer>
  </article>;
}
