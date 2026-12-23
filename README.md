# AgenticCheck

Deutschsprachiger MVP für den DACH-Markt: öffentliche Shop-Signale prüfen, PDF-Berichte erstellen, Akquise-Texte vorbereiten und anhand einer Outfit-Beschreibung passende Shops vergleichen.

## Lokal starten

Voraussetzung: **Node.js ab 18.20** (aktuelles LTS empfohlen) und npm.

```sh
npm install
npm run build
npm start
```

Im Browser **http://127.0.0.1:3000** öffnen. Für Entwicklung: `npm run dev` startet Vite und die API gemeinsam; die Vite-Adresse steht im Terminal. `npm run check` führt den Produktionsbuild inklusive TypeScript-Prüfung und die Tests aus. `PORT` überschreibt im Produktionsmodus den Port, `HOST` das standardmäßige Loopback-Interface.

Für die Veröffentlichung mit Render Free oder das Einrichten von Affiliate-Links siehe [DEPLOY.md](DEPLOY.md).

### Kurzer Testablauf

1. Im **Scanner** eine öffentliche Shop-URL eingeben oder ein Shop-Beispiel anklicken. Optional eine konkrete Produkt-URL derselben Domain angeben.
2. Den Score, die Befunde und Empfehlungen prüfen. Über **Als PDF drucken / speichern** im Druckdialog „Als PDF speichern“ wählen.
3. **http://127.0.0.1:3000/#vertrieb** öffnen. Dort können Sie einen Bericht in die Akquise-Vorlagen übernehmen und diese vor dem Versand bearbeiten. Die App verschickt keine Nachrichten.
4. Im **Style & Outfit-Finder** einen Beispiel-Wunschlook wählen oder einen eigenen beschreiben. Budget und Prioritäten sind optional. Aus einer Shopkarte lässt sich direkt eine Live-Prüfung starten.
5. Unter **Verlauf** in der Vertriebsansicht sind die letzten 30 lokal gespeicherten Berichte abrufbar und als CSV exportierbar.

## Daten und Aussagegrenzen

- Der Scanner macht begrenzte HTTP(S)-Anfragen an öffentliche Ziele und analysiert eine Stichprobe aus HTML, robots.txt und öffentlich auffindbaren Dateien. Bewertet werden Crawler- und llms.txt-Signale (25), Hinweise auf Protokolle (25), Produktdaten (35) und Technik (15). Er führt weder JavaScript im Shop aus noch prüft er private Protokoll-Integrationen, Produktfeeds, tatsächliche KI-Sichtbarkeit oder Käufe. Der Score ist kein offizielles Gütesiegel.
- Der Style-Finder arbeitet **ohne API-Schlüssel** mit regelbasiertem Textabgleich und einem kuratierten Shopkatalog, nicht mit einem externen KI-Modell. Preise, Bestände, Versand, Lieferländer und Rückgabe werden nicht live ermittelt; Werte dienen der Orientierung. Outfit-Eingaben werden nicht gespeichert.
- Die Shop-Berichte landen in `data/scans.json` (nicht im Repository). Diese Datei zum Löschen des lokalen Verlaufs bei gestopptem Server entfernen. Keine vertraulichen URLs eingeben. Der MVP hat keine Nutzerkonten: Für Mehrnutzer-Einsatz oder Veröffentlichung erst Zugriffsschutz, Datenschutz und Betriebskonzept ergänzen.
- Impressum, Datenschutz, PDF-Absender und Kontakt werden in `src/config/siteConfig.ts` eingetragen. Vor einer Veröffentlichung ergänzen. Bei der Akquise gelten die jeweiligen gesetzlichen Regeln für werbliche Kontaktaufnahme.

## API

| Methode | Pfad | Zweck |
| --- | --- | --- |
| POST | `/api/scan` | Shop prüfen: `{"url":"snocks.com","productUrl":"…"}` — Produkt-URL optional |
| GET | `/api/scans` | Lokalen Verlauf laden |
| GET | `/api/scans/:id` | Gespeicherten Bericht laden |
| GET | `/api/scans.csv` | Lokal gespeicherte Berichte exportieren |
| POST | `/api/style-finder` | Wunschlook: `{"prompt":"Schlichter Büro-Look im Winter unter 250 €","budget":250,"priorities":["preis-leistung"]}` — nur der Prompt ist Pflicht |
