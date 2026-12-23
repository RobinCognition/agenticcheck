import { ArrowRight, Clock3, ExternalLink, LoaderCircle, ScanLine } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { date, errorText, request } from './api';
import { siteConfig } from './config/siteConfig';
import { Outreach } from './Outreach';
import { Scanner } from './Scanner';
import { Style } from './Style';
import type { Scan, ScanSummary } from './types';
import './style.css';

const tabs = [
  ['scanner', 'Shop-Check'], ['style', 'Style-Finder'], ['angebot', 'Preise'],
] as const;
const salesTabs = [['scanner', 'Shop-Check'], ['akquise', 'Akquise-Vorlagen'], ['verlauf', 'Verlauf']] as const;
type Tab = typeof tabs[number][0] | 'vertrieb';
type SalesTab = typeof salesTabs[number][0];
type Info = { title: string; text: string; email?: string };
const currentTab = (): Tab => window.location.hash === '#vertrieb' ? 'vertrieb' :
  tabs.find(([id]) => '#'+id === window.location.hash)?.[0] ?? 'scanner';
const imprint = [
  siteConfig.imprintName, siteConfig.imprintStreet, siteConfig.imprintPostalCity, siteConfig.contactEmail,
  !siteConfig.imprintPostalCity || !siteConfig.contactEmail ? 'Weitere Angaben werden vor der Veröffentlichung ergänzt.' : '',
  siteConfig.imprintText,
].filter(Boolean).join('\n');

function App() {
  const [tab, setTab] = useState<Tab>(currentTab);
  const [salesTab, setSalesTab] = useState<SalesTab>('akquise');
  const [sender, setSender] = useState(siteConfig.senderName || 'Robin');
  const [info, setInfo] = useState<Info | null>(null);
  const inSales = tab === 'vertrieb';
  const view = inSales ? salesTab : tab;
  const [url, setUrl] = useState('');
  const [scan, setScan] = useState<Scan | null>(null);
  const [latest, setLatest] = useState<Scan | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [history, setHistory] = useState<ScanSummary[] | null>(null);
  const [opening, setOpening] = useState('');
  const report = useRef(false);
  function show(next: Tab, scroll = true) {
    if (currentTab() !== next) window.history.pushState(null, '', '#'+next);
    setTab(next);
    if (scroll) window.scrollTo(0, 0);
  }
  function showSales(next: SalesTab, scroll = true) {
    setSalesTab(next);
    if (scroll) window.scrollTo(0, 0);
  }
  function goToContact() {
    document.getElementById('kontakt')?.scrollIntoView({ behavior: 'smooth' });
  }
  function askForCall() {
    setInfo({
      title: 'Erstgespräch anfragen',
      text: siteConfig.contactEmail ? 'Schreiben Sie uns mit Ihrer Shop-Adresse und dem Thema, das Sie besprechen möchten.' :
        'Terminanfragen sind derzeit noch nicht möglich. Sie können Ihren Shop-Bericht als PDF speichern.',
      email: siteConfig.contactEmail,
    });
  }
  useEffect(() => {
    const update = () => setTab(currentTab());
    window.addEventListener('popstate', update);
    window.addEventListener('hashchange', update);
    return () => { window.removeEventListener('popstate', update); window.removeEventListener('hashchange', update); };
  }, []);
  useEffect(() => {
    let cancelled = false;
    if (view !== 'verlauf' && view !== 'akquise') return;
    setHistoryError('');
    void request<ScanSummary[]>('/api/scans').then(async (items) => {
      if (cancelled) return;
      setHistory(items);
      if (view === 'akquise' && !scan && items[0]) {
        const saved = await request<Scan>('/api/scans/'+items[0].id);
        if (!cancelled) setLatest(saved);
      }
    }).catch((error) => { if (!cancelled) setHistoryError(errorText(error)); });
    return () => { cancelled = true; };
  }, [view, scan]);
  useEffect(() => {
    if (view === 'scanner' && scan && !busy && report.current) {
      report.current = false;
      document.getElementById('scan-report')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [view, scan, busy]);
  async function runScan(value: string, product?: string) {
    if (inSales) showSales('scanner');
    else show('scanner');
    if (busy) return;
    setUrl(value);
    setBusy(true);
    setError('');
    setScan(null);
    try {
      const result = await request<Scan>('/api/scan', { url: value, productUrl: product });
      report.current = true;
      setScan(result);
      setLatest(result);
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  async function openScan(id: string, intoScanner = true) {
    setOpening(id);
    setHistoryError('');
    try {
      const saved = await request<Scan>('/api/scans/'+id);
      report.current = intoScanner;
      setUrl(saved.url);
      setScan(saved);
      setError('');
      if (intoScanner) showSales('scanner', false);
    } catch (error) {
      setHistoryError(errorText(error));
    } finally {
      setOpening('');
    }
  }
  const current = scan || latest;
  return <>
    <header className="top no-print"><div className="wrap nav">
      <a href="#scanner" className="brand" onClick={(event) => { event.preventDefault(); show('scanner'); }}><span className="brand-icon"><ScanLine size={20} /></span>Agentic<span>Check</span></a>
      <nav aria-label="Hauptnavigation">{tabs.map(([id, label]) => <a key={id} href={'#'+id} aria-current={tab === id ? 'page' : undefined} onClick={(event) => { event.preventDefault(); show(id); }}>{label}</a>)}</nav>
    </div></header>
    <main>
      {inSales && <div className="wrap sales-toolbar no-print"><strong>Vertrieb</strong><nav aria-label="Vertriebswerkzeuge">{salesTabs.map(([id, label]) => <button key={id} aria-current={salesTab === id ? 'page' : undefined} onClick={() => showSales(id)}>{label}</button>)}</nav></div>}
      {view === 'scanner' && <><Scanner url={url} setUrl={setUrl} busy={busy} error={error} scan={scan} onScan={(value, product) => void runScan(value, product)} onContact={goToContact} onOutreach={inSales ? () => showSales('akquise') : undefined}/><Offer onContact={askForCall} onCheck={() => document.getElementById('shop-url')?.focus()}/></>}
      <div className="no-print" hidden={view !== 'style'}><Style scanBusy={busy} onScan={(shop) => void runScan(shop)} /></div>
      {view === 'angebot' && <Offer standalone onCheck={() => show('scanner')} onContact={askForCall} />}
      {view === 'akquise' && <>{historyError && <p className="wrap alert" role="alert">{historyError}</p>}<Outreach key={current?.id ?? 'manual'} scan={current} history={history || []} opening={Boolean(opening)} onSelect={(id) => void openScan(id, false)} sender={sender} onSender={setSender}/></>}
      {view === 'verlauf' && <section className="wrap page">
        <div className="section-heading"><div><div className="eyebrow"><Clock3 size={16} /> GESPEICHERTE PRÜFUNGEN</div><h1>Verlauf</h1><p>Die letzten 30 Prüfungen dieser Installation.</p></div>{Boolean(history?.length) && <a className="button secondary" href="/api/scans.csv" download>CSV exportieren</a>}</div>
        {historyError && <p className="alert" role="alert">{historyError}</p>}
        {history === null && !historyError && <div className="card empty"><LoaderCircle size={22} className="spin" /> Verlauf wird geladen …</div>}
        {history?.length === 0 && <div className="card empty"><Clock3 size={24} /><h2>Keine gespeicherten Prüfungen</h2><p>Berichte werden nur gespeichert, wenn der Verlauf für diese Installation aktiviert ist.</p><button className="button primary" onClick={() => showSales('scanner')}>Zum Shop-Check <ArrowRight size={16}/></button></div>}
        {history && history.length > 0 && <div className="card history-list">{history.map((item) => <div key={item.id} className="history-row"><strong className="history-score">{item.score}<small>/100</small></strong><div><strong>{item.shopName}</strong><small>{item.domain} · {item.platform} · {date(item.scannedAt)}</small></div><button className="button secondary" disabled={Boolean(opening) || busy} onClick={() => void openScan(item.id)}>{opening === item.id ? 'Öffnet …' : 'Bericht öffnen'}<ArrowRight size={15}/></button></div>)}</div>}
      </section>}
    </main>
    <footer className="no-print"><div className="wrap footer-row"><div><strong>{siteConfig.name}</strong><small>KI-Shopping-Check für Onlineshops im DACH-Raum</small></div><div><ConfigLink label="Impressum" url={siteConfig.imprintUrl} text={imprint} onOpen={setInfo}/><ConfigLink label="Datenschutz" url={siteConfig.privacyUrl} text={siteConfig.privacyText} onOpen={setInfo}/></div></div></footer>
    <InfoDialog info={info} onClose={() => setInfo(null)} />
  </>;
}

function ConfigLink({ label, url, text, onOpen }: { label: string; url: string; text: string; onOpen: (info: Info) => void }) {
  return url ? <a href={url}>{label}</a> : <button type="button" onClick={() => onOpen({ title: label, text: text || 'Die Angaben werden vor der Veröffentlichung ergänzt.' })}>{label}</button>;
}

function InfoDialog({ info, onClose }: { info: Info | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (info && !dialog.current?.open) dialog.current?.showModal();
  }, [info]);
  return <dialog ref={dialog} aria-labelledby="info-title" className="card info-dialog no-print" onClose={onClose}>
    {info && <><h2 id="info-title">{info.title}</h2><p>{info.text}</p>
      <div className="actions">{info.email && <a className="button primary" href={'mailto:'+info.email}>E-Mail schreiben</a>}<form method="dialog"><button className="button secondary">Schließen</button></form></div>
    </>}
  </dialog>;
}

function Offer({ standalone, onCheck, onContact }: { standalone?: boolean; onCheck: () => void; onContact: () => void }) {
  const Headline = standalone ? 'h1' : 'h2';
  return <section className={'wrap offer no-print '+(standalone ? 'page' : '')}>
    <div className="section-heading"><div><div className="eyebrow">SO FUNKTIONIERT’S</div><Headline>Von der Diagnose zur Umsetzung</Headline><p>KI-Shopping-Dienste brauchen verständliche Produktdaten. Für Shopware, WooCommerce, JTL und Shopify unterscheiden sich die Möglichkeiten. Der Check zeigt, wo sich eine genauere Prüfung lohnt.</p></div></div>
    <div className="offer-grid">
      <article className="card piece"><span className="num">01</span><h3>Technischer Erst-Check</h3><strong>Kostenlos</strong><p>Öffentliche Produktdaten, Crawler-Regeln, Sitemap und Hinweise auf UCP, ACP oder MCP prüfen.</p><button className="text-button" onClick={onCheck}>Shop prüfen <ArrowRight size={15}/></button></article>
      <article className="card piece"><span className="num">02</span><h3>Umsetzung für Ihren Shop</h3><strong>1.500–3.500 €</strong><p>Relevante Produktdaten und Integrationen einrichten. Der genaue Umfang wird vorab vereinbart.</p></article>
      <article className="card piece"><span className="num">03</span><h3>Laufende Pflege</h3><strong>290–590 € / Monat</strong><p>Optional: Produktfeeds und Integrationen bei Änderungen weiter pflegen.</p></article>
    </div>
    <div className="booking" id="kontakt"><div><h3>Fragen zu Ihrem Shop?</h3><p>Ordnen Sie die Ergebnisse in einem 15-minütigen Erstgespräch ein.</p></div>{siteConfig.bookingUrl ? <a className="button primary" href={siteConfig.bookingUrl}>Erstgespräch buchen <ExternalLink size={16}/></a> : <button className="button primary" onClick={onContact}>Erstgespräch anfragen <ArrowRight size={16}/></button>}</div>
  </section>;
}

createRoot(document.getElementById('root')!).render(<App />);
