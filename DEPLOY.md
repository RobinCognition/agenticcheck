# AgenticCheck für 0 € starten

Der Style-Finder nutzt einen eigenen Katalog und Textregeln. Es gibt keinen kostenpflichtigen KI-Dienst, keinen API-Schlüssel und keine Datenbank. Auf Render können Sie mit dem **Free**-Tarif und der kostenlosen `.onrender.com`-Adresse starten. Prüfen Sie vor dem Bestätigen, dass **Free** ausgewählt ist, und buchen Sie keine Zusatzdienste.

## 1. Dateien für die Veröffentlichung vorbereiten

1. Entpacken Sie die ZIP-Datei. Öffnen Sie `src/config/siteConfig.ts` in einem Texteditor. Prüfen Sie `imprintName` und `imprintStreet` und ergänzen Sie PLZ und Ort in `imprintPostalCity` sowie Ihre geschäftliche E-Mail-Adresse in `contactEmail`. Tragen Sie weitere erforderliche Angaben in `imprintText` und den geprüften Datenschutzhinweis in `privacyText` ein. Alternativ führen `imprintUrl` und `privacyUrl` auf bereits veröffentlichte Rechtstexte. Für mehrzeiligen Text zwischen einfachen Anführungszeichen verwenden Sie `\n`. Pflegen Sie den Absender für den PDF-Bericht (`senderName`, `senderCompany`). `bookingUrl` ist optional: Ohne Termin-Link öffnet sich eine Kontaktbox.
2. Legen Sie auf [GitHub](https://github.com/new) in Ihrem eigenen Konto ein **privates Repository** an. Wählen Sie unter **Add file → Upload files** den **Inhalt** des entpackten Projektordners, nicht die ZIP-Datei. `render.yaml` und `package.json` müssen auf der obersten Ebene liegen. Speichern Sie mit **Commit changes**. Laden Sie keine Zugangsdaten, `.env`-Dateien oder `data/scans.json` hoch.

Für eine geschäftsmäßige Website in Deutschland nennt [§ 5 Abs. 1 Nr. 2 DDG](https://www.gesetze-im-internet.de/ddg/__5.html) ausdrücklich die E-Mail-Adresse. Nutzen Sie eine geschäftliche Adresse, keine private; ein Formular allein ersetzt diese Angabe nicht. Die App ist noch nicht zur öffentlichen Freigabe vorgesehen, solange Rechtsangaben fehlen.

## 2. Kostenlos auf Render veröffentlichen

1. Melden Sie sich im eigenen Konto unter [Render Dashboard](https://dashboard.render.com/) an und wählen Sie **New → Blueprint**.
2. Verbinden Sie GitHub und geben Sie Render nur Zugriff auf dieses Repository. Wählen Sie es aus. Der Blueprint in `render.yaml` enthält den Build- und Startbefehl.
3. Prüfen Sie, ob das Web Service-Angebot **Free** angezeigt wird. Wählen Sie keine kostenpflichtige Instanz, Datenbank, Disk oder eigene Domain. Bestätigen Sie den Blueprint und warten Sie, bis der Deploy erfolgreich ist.
4. Klicken Sie auf die erzeugte HTTPS-Adresse. Prüfen Sie Shop-Check, Style-Finder, Impressum, Datenschutz und Kontakt auf dem Handy. Erst danach teilen Sie die Adresse.

[Render Free](https://render.com/docs/free) hat Grenzen: Der erste Aufruf nach Inaktivität kann dauern, und beim Erreichen der Freigrenzen kann der Dienst pausieren. Auf dem öffentlichen Blueprint wird der Scan-Verlauf absichtlich nicht gespeichert: Ohne Login wären frühere Berichte für alle sichtbar. Für private Arbeit mit gespeichertem Verlauf starten Sie die App lokal nach `README.md`. `/#vertrieb` öffnet die Vertriebsansicht; der versteckte Navigationspunkt ist **kein** Passwortschutz. Dort keine vertraulichen Daten hinterlegen.

Die Alternative per Docker ist zum lokalen Betrieb oder für eigenes Hosting gedacht. Bei Fly.io und Railway kann die Nutzung Geld kosten; für den Null-Euro-Start empfehlen wir den Render-Free-Blueprint.

## 3. Provisionen einrichten

1. Bewerben Sie sich mit der **fertigen Website** bei [Awin](https://www.awin.com/de/publisher) als Publisher und, wenn Amazon-Produkte später Teil des Angebots werden, beim [Amazon PartnerNet](https://partnernet.amazon.de/). [Tradedoubler](https://www.tradedoubler.com/de/publisher) ist eine weitere Möglichkeit. Prüfen Sie die Konditionen vor dem Anmelden. Bei Awin beantragen Sie anschließend separat die Freigabe der Händler, zu denen Sie verlinken wollen. Nicht jeder Shop hat ein passendes Programm, und nicht jede Teilnahme wird freigegeben.
2. Nach der Freigabe erzeugen Sie **im Partner-Dashboard** Ihren Tracking-Link für den jeweiligen Shop und das richtige Land. Kopieren Sie ihn vollständig. Öffnen Sie in GitHub `server/affiliateConfig.js` über das Stiftsymbol und ergänzen Sie je Domain eine Zeile. Beispiel mit einem bewusst nicht nutzbaren Link:

   ```js
   'zalando.de': 'https://partnernetzwerk.example/ihr-generierter-link',
   ```

   Speichern Sie mit **Commit changes**; Render baut die Änderung neu. Verwenden Sie keine Passwörter oder API-Schlüssel. Normale Links bleiben ohne Tracking und die Provision ändert nicht die Reihenfolge der Empfehlungen. Für eine Suchseite können Sie zusätzlich `{ shopUrl: '…', searchUrlTemplate: '…{destination}' }` angeben, **wenn** Ihr Partnerprogramm diese Form von Deeplinks unterstützt und Sie die Vorlage dafür geprüft haben. Sonst bleibt der Suchlink ein normaler Link. Für Österreich und die Schweiz separate Domain-Einträge einsetzen, wenn das Partnerprogramm dafür eigene Links vorsieht.
3. Ein Klick allein bringt üblicherweise keine Provision. Das Netzwerk rechnet Ihnen einen **qualifizierten und bestätigten Kauf** zu, wenn Tracking und Programmbedingungen erfüllt sind. Stornos und Retouren können die Provision reduzieren. Auszahlung, mögliche Schwelle, Bank- und Steuerangaben verwalten Sie im Partner-Dashboard. Prüfen Sie nach dem Deploy, ob die markierten Links zu den richtigen Seiten führen und ob das Dashboard Klicks erfasst; tätigen Sie keine Testkäufe über eigene Links.
4. Die App markiert hinterlegte Links mit `*` und erklärt die mögliche Provision vor den Shops. Prüfen Sie zusätzlich die Vorgaben des Netzwerks sowie Werbekennzeichnung und Datenschutzhinweise. Falls Sie später Amazon-Links ergänzen, verlangt Amazon zusätzlich den [Hinweis zur Teilnahme](https://partnernet.amazon.de/help/operating/agreement): „Als Amazon-Partner verdiene ich an qualifizierten Verkäufen“. Amazon ist nicht im aktuellen Modekatalog enthalten.
