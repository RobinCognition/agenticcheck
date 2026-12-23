import { ArrowDown, ArrowRight, Check, CircleAlert, ExternalLink, LoaderCircle, ScanLine, Shirt, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { errorText, euro, request } from './api';
import type { StyleResult } from './types';

const examples = [
  ['Business im Winter', 'Minimalistisches Business-Casual-Outfit für den Winter, unter 250 €, starke Preis-Leistung.'],
  ['Nachhaltige Streetwear', 'Nachhaltiger Oversize-Streetwear-Look für den Alltag mit Hoodie, Jeans und guten Basics.'],
  ['Wochenend-Wanderung', 'Funktionales Outdoor-Outfit für Wochenend-Wanderungen mit Regenjacke und Wanderschuhen, bestes Preis-Leistungs-Verhältnis.'],
  ['Secondhand fürs Dinner', 'Eleganter Vintage-Look fürs Abendessen mit schwarzem Blazer und Loafern unter 140 €.'],
  ['Leichtes Reise-Outfit', 'Schlichtes Reise-Outfit für den Sommer in Beige und Weiß, bequem mit Sneakern.'],
] as const;
const filters = [
  ['preis-leistung','Beste Preis-Leistung'], ['nachhaltig','Nachhaltig'], ['schneller-versand','Schneller Versand'], ['premium','Premium-Qualität'], ['lokal-dach','DACH-Anbieter'],
] as const;
const labels: Record<string, string> = { streetwear: 'Streetwear', minimalistisch: 'Minimalistisch', business: 'Business Casual', elegant: 'Elegant', outdoor: 'Outdoor', sportlich: 'Sportlich', nachhaltig: 'Nachhaltig', vintage: 'Vintage / Secondhand', basics: 'Basics', premium: 'Premium', alltag: 'Alltag', abend: 'Abend / Event', reise: 'Reise' };
const swatches: Record<string, string> = { Schwarz: '#1b1b22', Weiß: '#fff', Grau: '#81828a', Beige: '#d7c2a0', Navy: '#172d4a', Blau: '#3875ae', Oliv: '#65734b', Grün: '#34714f', Braun: '#7c5743', Rot: '#963f48', Rosa: '#e8aac4' };
const markets: Record<string, string> = { DE: 'Deutschland', AT: 'Österreich', CH: 'Schweiz' };

export function Style({ onScan, scanBusy }: { onScan: (url: string) => void; scanBusy: boolean }) {
  const [prompt, setPrompt] = useState('');
  const [budget, setBudget] = useState(250);
  const [budgetSet, setBudgetSet] = useState(false);
  const [occasion, setOccasion] = useState('');
  const [gender, setGender] = useState('');
  const [country, setCountry] = useState('DE');
  const [priorities, setPriorities] = useState<string[]>([]);
  const [result, setResult] = useState<StyleResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const results = useRef<HTMLElement>(null);
  useEffect(() => {
    if (result) results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [result]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      setResult(await request<StyleResult>('/api/style-finder', { prompt, budget: budgetSet ? budget : undefined, occasion: occasion || undefined, gender: gender || undefined, priorities, country }));
    } catch (error) {
      setResult(null);
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  return <>
    <section className="hero style-hero"><div className="hero-ring" aria-hidden="true" /><div className="wrap hero-grid style-grid">
      <div><div className="eyebrow hero-label"><Sparkles size={15} /> OUTFIT-FINDER · DACH</div>
        <h1>Ihr Stil. Ihr Budget. <em>Die passenden Läden.</em></h1>
        <p className="hero-copy">Beschreiben Sie Ihren Wunschlook. Der Style-Finder stellt ein Outfit zusammen und vergleicht passende Anbieter für Deutschland, Österreich und die Schweiz.</p>
        <button type="button" className="hero-jump" onClick={() => document.getElementById('style-form')?.scrollIntoView({ behavior: 'smooth' })}><ArrowDown size={16} /> Outfit zusammenstellen</button>
      </div>
      <form id="style-form" className="card scanner-card style-form" onSubmit={submit}>
        <div className="tile-icon"><Shirt size={22} /></div><h2>Was möchten Sie tragen?</h2>
        <label htmlFor="style-prompt">Ihr Wunschlook</label>
        <textarea id="style-prompt" required minLength={5} maxLength={1000} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Z. B. ein schlichter Büro-Look für den Winter mit schwarzem Mantel und guten Basics …" />
        <div className="examples style-examples">{examples.map(([label, text]) => <button key={label} className="chip" type="button" onClick={() => setPrompt(text)}>{label}</button>)}</div>
        <div className="budget-row"><label htmlFor="budget">Budget</label><span>{budgetSet ? euro(budget) : 'Automatisch'}</span></div>
        <input id="budget" type="range" min="50" max="1500" step="10" value={budget} aria-valuetext={budgetSet ? euro(budget) : 'Automatisch, Vorschlag 250 Euro'} onChange={(event) => { setBudget(Number(event.target.value)); setBudgetSet(true); }} />
        <div className="range-labels subtle"><span>50 €</span>{budgetSet && <button type="button" className="text-button" onClick={() => setBudgetSet(false)}>Automatisch</button>}<span>1.500 €</span></div>
        <div className="select-grid"><label>Anlass<select value={occasion} onChange={(event) => setOccasion(event.target.value)}>
          <option value="">Automatisch</option><option value="alltag">Alltag</option><option value="business">Büro / Business</option><option value="abend">Abend / Event</option><option value="outdoor">Outdoor / Sport</option><option value="reise">Reise</option>
        </select></label><label>Sortiment<select value={gender} onChange={(event) => setGender(event.target.value)}>
          <option value="">Automatisch</option><option value="unisex">Unisex</option><option value="damen">Damen</option><option value="herren">Herren</option>
        </select></label><label>Land<select value={country} onChange={(event) => setCountry(event.target.value)}>
          <option value="DE">DE · Deutschland</option><option value="AT">AT · Österreich</option><option value="CH">CH · Schweiz</option>
        </select></label></div>
        <fieldset><legend><SlidersHorizontal size={14} /> Prioritäten</legend><div className="examples">{filters.map(([key, label]) => {
          const selected = priorities.includes(key);
          return <button key={key} type="button" className={'chip '+(selected ? 'active' : '')} aria-pressed={selected} onClick={() => setPriorities(selected ? priorities.filter((item) => item !== key) : [...priorities, key])}>{selected && <Check size={13} />}{label}</button>;
        })}</div></fieldset>
        <button type="submit" className="button primary wide" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17}/>} {busy ? 'Outfit wird erstellt …' : 'Outfit & Shops finden'} <ArrowRight size={17}/></button>
        {error && <p role="alert" className="alert"><CircleAlert size={17} />{error}</p>}
      </form>
    </div></section>
    <section ref={results} className={'wrap style-results '+(result ? 'has-results' : '')} aria-live="polite">
      {result && <>
        <div className="section-heading"><div><div className="eyebrow">IHR LOOK</div><h2>Outfit-Zusammenstellung</h2><p>{result.analysis.styles.map((style) => labels[style] || style).join(' · ')} | {result.analysis.occasion}{result.analysis.season && ' · '+result.analysis.season}{result.analysis.fit && ' · '+result.analysis.fit} · {result.analysis.gender === 'damen' ? 'Damen' : result.analysis.gender === 'herren' ? 'Herren' : 'Unisex'}</p></div>
        <div className="total"><strong>{euro(result.total)}</strong><span>{result.analysis.budget === null ? 'geschätzter Gesamtpreis' : 'geschätzt bei '+euro(result.analysis.budget)+' Budget'}</span></div></div>
        {result.analysis.budget !== null && result.total > result.analysis.budget && <p className="alert"><CircleAlert size={17} /> Die Schätzung liegt {euro(result.total - result.analysis.budget)} über dem Budget. Secondhand kaufen oder vorhandene Teile kombinieren.</p>}
        {result.tightBrandBudget && result.analysis.budget !== null && <p className="budget-notice"><strong>Realitätscheck zum Budget:</strong> Neue Marken-Sneaker (z. B. Dunks/Campus) oder Hoodies (Carhartt/Stüssy) kosten einzeln oft 90–130 €. Bei {euro(result.analysis.budget)} lohnt sich ein neues Key-Piece. Die übrigen Teile lassen sich mit Basics oder Secondhand ergänzen, etwa über Vinted.</p>}
        <div className="outfit-grid">{result.items.map((item, i) => <article className="card piece" key={item.name}><span className="num">{String(i + 1).padStart(2, '0')}</span><h3>{item.name}</h3><p className="piece-color"><span className="swatch" aria-hidden="true" style={{ background: swatches[item.color] }}/>{item.color}</p><p>{item.note}</p><strong>{euro(item.price)}</strong><small>{euro(item.range[0])} – {euro(item.range[1])}</small></article>)}</div>
        <div className="section-heading shop-heading"><div><div className="eyebrow">ANBIETER-VERGLEICH</div><h2>Passende Shops entdecken</h2><p>Sortiert nach Stilpassung, Budget und Ihren Prioritäten · {markets[result.analysis.country]}.</p></div></div>
        <aside className="comparison-notice"><p>{result.disclaimer}</p>
          {result.analysis.country === 'CH' && <p>Budget und Schätzungen sind in EUR; Shop- und Versandpreise können in CHF anfallen.</p>}
          {result.shops.some((shop) => shop.isAffiliate || shop.isSearchAffiliate) && <p><strong>Werbehinweis:</strong> * Mit Sternchen gekennzeichnete Links sind Affiliate-Links. Beim Kauf erhalten wir ggf. eine Provision – für dich entstehen keine Mehrkosten.</p>}
        </aside>
        <div className="shops-grid">{result.shops.map((shop) => <article key={shop.domain} className="card shop-card"><div className="shop-head"><div><h3>{shop.name}</h3><small>{shop.domain}</small></div><span className="chip active">{shop.match} % Passung</span></div>
          <div className="shop-prices"><strong>{shop.value.toLocaleString('de-DE')} / 10 <small>Preis-Leistung</small></strong><span>{shop.tier} · {euro(shop.range[0])}–{euro(shop.range[1])}</span></div>
          <p>{shop.why}</p><p><strong>Stärke:</strong> {shop.strength}</p><p><strong>Zu beachten:</strong> {shop.caveat}</p><p className="subtle">{shop.delivery}</p>
          <div className="actions"><a className="button primary" href={shop.searchUrl} target="_blank" rel={shop.isSearchAffiliate ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}>Passende Teile suchen{shop.isSearchAffiliate ? ' *' : ''} <ExternalLink size={15} /></a><a className="text-button" href={shop.shopUrl} target="_blank" rel={shop.isAffiliate ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}>Zum Shop{shop.isAffiliate ? ' *' : ''} <ExternalLink size={14} /></a></div>
          <p className="search-context subtle">{shop.searchViaWeb ? 'Websuche auf dieser Shop-Domain' : 'Shop-Suche'}: {shop.searchQuery}</p>
          <button className="text-button shop-scan" type="button" disabled={scanBusy} onClick={() => onScan(shop.url)}><ScanLine size={14} /> {scanBusy ? 'Scan läuft …' : 'KI-Readiness scannen'}</button>
        </article>)}</div>
      </>}
    </section>
  </>;
}
