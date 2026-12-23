import { Check, Clipboard, Copy, Mail, MessagesSquare, Phone, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { siteConfig } from './config/siteConfig';
import type { Finding, Scan, ScanSummary } from './types';

const plainFindings: Record<string, string> = {
  'Zugriff für KI- und Such-Crawler': 'Automatische Suchdienste dürfen womöglich nicht alle geprüften Seiten lesen.',
  'llms.txt': 'Ergänzen Sie eine kurze Übersicht mit Links zu Sortiment, Versand und Rückgabe.',
  'UCP-Profil': 'Der Check hat keinen öffentlichen Hinweis gefunden, dass Einkaufsassistenten auf die Shop-Funktionen zugreifen können.',
  'ACP-Hinweis': 'Eine öffentlich sichtbare Verbindung für den Einkauf über ChatGPT war nicht erkennbar.',
  'MCP-Hinweis': 'Eine öffentlich sichtbare Möglichkeit, Ihr Sortiment über einen KI-Assistenten abzurufen, war nicht erkennbar.',
  'GTIN / EAN': 'Die geprüfte Seite stellt keine eindeutige Handelsnummer bereit. Sie hilft Diensten, das Produkt korrekt zuzuordnen.',
  'Product in JSON-LD': 'Die Produktdaten waren in der Stichprobe nicht in einer für Programme gut lesbaren Form erkennbar.',
};
const plainFinding = (finding: Finding) => plainFindings[finding.title] || finding.recommendation;

export function Outreach({ scan, history, opening, onSelect, sender, onSender }: {
  scan: Scan | null; history: ScanSummary[]; opening: boolean; onSelect: (id: string) => void;
  sender: string; onSender: (value: string) => void;
}) {
  const [shop, setShop] = useState(scan?.shopName || '');
  const [domain, setDomain] = useState(scan?.domain || '');
  const [score, setScore] = useState(scan?.score.toString() || '');
  const [platform, setPlatform] = useState(scan?.platform || '');
  const [findings, setFindings] = useState(scan?.nextSteps.map(plainFinding).join('\n') || '');
  const [copied, setCopied] = useState('');
  const [copyError, setCopyError] = useState('');
  const name = shop.trim() || '[Shop-Name]';
  const web = domain.trim() || '[Domain]';
  const scoreText = score.trim() ? score + '/100' : '[Score]/100';
  const issues = findings.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 3);
  const bullets = (issues.length ? issues : ['[Konkreten Befund aus dem Check einsetzen]']).map((line) => '• ' + line).join('\n');
  const setup = scan && scan.nextSteps.length === 0 && !issues.length ? 'In der Stichprobe gab es keine priorisierten Lücken.' : 'Diese Prüfpunkte würde ich zuerst ansehen:\n'+bullets;
  const signature = sender.trim() || '[Absendername]';
  const subject = 'KI-Shopping-Check für '+name;
  const knownPlatform = platform.trim() && platform.trim().toLowerCase() !== 'unbekannt' ? ' Shop-System: '+platform.trim()+'.' : '';
  const booking = siteConfig.bookingUrl ? '\n\nHier können Sie bei Interesse einen Termin wählen: '+siteConfig.bookingUrl : '';
  const mail = 'Hallo '+name+'-Team,\n\nkönnen Einkaufsassistenten Ihre Produkte leicht verstehen? Ich habe '+web+' stichprobenartig geprüft: '+scoreText+'.'+knownPlatform+'\n\n'+setup+'\n\nSoll ich Ihnen den Kurzreport schicken? Ich gehe die Ergebnisse bei Interesse gern in 15 Minuten mit Ihnen durch.'+booking+'\n\nViele Grüße\n'+signature;
  const templates = [
    { id: 'mail', icon: Mail, title: 'Cold-E-Mail', text: 'Betreff: '+subject+'\n\n'+mail },
    { id: 'linkedin', icon: MessagesSquare, title: 'LinkedIn-Erstnachricht', text: 'Hallo, ich habe '+web+' in einer kurzen KI-Shopping-Stichprobe geprüft ('+scoreText+'). '+(issues[0] || 'Eine Übersicht der geprüften Signale habe ich zusammengestellt.')+' Soll ich Ihnen den Kurzreport zusenden? Viele Grüße, '+signature },
    { id: 'follow', icon: RotateCcw, title: 'Follow-up nach 3–4 Tagen', text: 'Betreff: Kurz nachgefragt: KI-Shopping-Check für '+name+'\n\nHallo '+name+'-Team,\n\nich wollte kurz zu meinem Check für '+web+' nachfassen. '+(issues[0] ? 'Ein guter erster Prüfpunkt: '+issues[0] : 'Gern erkläre ich, was der Check abdeckt und was nicht.')+'\n\nInteresse an der Zusammenfassung oder einem Austausch von 15 Minuten? Wenn das Thema gerade nicht ansteht, ist das natürlich in Ordnung.\n\nViele Grüße\n'+signature },
    { id: 'call', icon: Phone, title: 'Leitfaden: 15-Minuten-Erstgespräch', text: '0–3 Min. · Ziel und Shop-Setup verstehen\nWelche Produktgruppen sind wichtig? Welche Feeds und Vertriebskanäle bestehen?\n\n3–8 Min. · Befunde für '+name+' ('+scoreText+') einordnen\n'+setup+'\nStichprobe, keine Sichtbarkeits- oder Umsatzgarantie.\n\n8–12 Min. · Umfang und Preisrahmen\nJe nach Aufwand: 1.500–3.500 € für die Umsetzung. Optionale Pflege: 290–590 € pro Monat. Welche Schritte wären für Sie sinnvoll?\n\n12–15 Min. · Nächster Schritt\nReport senden und bei Interesse ein schriftliches Angebot mit Umfang, Zuständigkeiten und Terminen vorlegen.' },
  ];
  async function copy(id: string, text: string) {
    setCopied('');
    setCopyError('');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      setCopyError('Automatisches Kopieren ist nicht verfügbar. Bitte den Text markieren und manuell kopieren.');
    }
  }
  return <section className="wrap page">
    <div className="section-heading"><div><div className="eyebrow"><Clipboard size={15} /> VERTRIEBS-WERKZEUG</div><h1>Akquise-Vorlagen</h1><p>{scan ? 'Aus Ihrem ausgewählten Bericht vorausgefüllt. Sie können alle Angaben bearbeiten.' : 'Shop-Daten und Befunde eintragen oder zuerst einen Shop prüfen.'}</p></div></div>
    <div className="card outreach-fields">
      <label>Gespeicherten Shop wählen<select value={scan?.id || ''} disabled={opening || !history.length} onChange={(event) => { if (event.target.value) onSelect(event.target.value); }}>
        {!history.some(({ id }) => id === scan?.id) && <option value={scan?.id || ''}>{scan ? 'Aktueller Bericht' : history.length ? 'Bitte wählen' : 'Keine gespeicherten Berichte'}</option>}
        {history.map((entry) => <option key={entry.id} value={entry.id}>{entry.shopName} · {entry.domain} · {new Date(entry.scannedAt).toLocaleString('de-DE')}</option>)}
      </select></label>
      <label>Absendername<input value={sender} onChange={(event) => onSender(event.target.value)} placeholder="Robin" /></label>
      <label>Shop-Name<input value={shop} onChange={(event) => setShop(event.target.value)} placeholder="Name des Shops" /></label>
      <label>Domain<input value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="shop.de" /></label>
      <label>Score (von 100)<input type="number" min="0" max="100" value={score} onChange={(event) => setScore(event.target.value)} /></label>
      <label>Plattform<input value={platform} onChange={(event) => setPlatform(event.target.value)} placeholder="z. B. Shopware 6" /></label>
      <label className="span-all">Bis zu drei Befunde (jeweils eine Zeile)<textarea value={findings} onChange={(event) => setFindings(event.target.value)} placeholder="Befund und konkrete Empfehlung" rows={4} /></label>
    </div>
    <p className="subtle report-note">Vor dem Versand Angaben und die jeweils geltenden Regeln für Werbenachrichten prüfen. AgenticCheck versendet nichts automatisch.</p>
    <div aria-live="polite">{copyError && <p className="alert">{copyError}</p>}</div>
    <div className="template-grid">{templates.map(({ id, icon: Icon, title, text }) => <article key={id} className="card template-card">
      <div className="shop-head"><span className="tile-icon"><Icon size={19}/></span><button className="button secondary" onClick={() => void copy(id, text)}>{copied === id ? <Check size={15} /> : <Copy size={15} />}{copied === id ? 'Kopiert' : 'Kopieren'}</button></div>
      <h2>{title}</h2><pre>{text}</pre>
      {id === 'mail' && <a className="button primary mailto" href={'mailto:?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(mail)}><Mail size={15} /> In E-Mail-App öffnen</a>}
    </article>)}</div>
  </section>;
}
