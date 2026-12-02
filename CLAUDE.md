# Klarwerk AI – Demo-Shop (Regeln für Claude)

Quellen: `docs/Projektanweisungen_Klarwerk-AI.md`, `docs/Designsystem_Stil-C.md`. Bei Widerspruch gelten diese Dokumente.

## Projekt
- Demo-Shop für KI-Management-Leistungen, B2B für Industrieunternehmen. Alles ist erfunden: keine echten Firmen-, Personen- oder Kundendaten.
- Fünf Pakete in dieser Reihenfolge: Strategie (Conversational AI & Digital Analytics Strategy), Governance (Data Governance, Compliance & AI), Automatisierung (AI Automation & LowCode Integration), Agenten und BI (AI Agents & Generative Business Intelligence), Head of AI (Strategic AI Business Management).

## Arbeitsweise
- Knapp und sachlich antworten, ohne Füllsätze. Bei Unklarheit erst nachfragen, statt zu raten.
- In kleinen Schritten arbeiten: pro Runde eine Änderung. Fachbegriffe kurz erklären.
- Gestaltungsänderungen erst vorschlagen und nach Freigabe umsetzen. Gestaltungsentscheidungen in einem Satz begründen.

## Git und GitHub
- Git ist eingerichtet (Zweig `main`), GitHub CLI `gh` ist installiert.
- **Commit und Push nur, wenn ich ausdrücklich darum bitte.** Niemals von selbst committen, pushen, Zweige löschen oder Verlauf umschreiben (kein `--force`, kein `reset --hard` ohne Rückfrage).
- **Vor jedem Commit und Push alle betroffenen Dateien prüfen** auf Passwörter, API-Schlüssel, Tokens, private Schlüssel und echte persönliche Daten (echte Namen, Adressen, Telefonnummern, E-Mail-Adressen außer `*.example`). Fundstellen nennen und erst nach meiner Freigabe weitermachen.
- `.gitignore` schützt geheime Dateien (`.env`, `*.key`, `*.pem`, `credentials*`, `.claude/settings.local.json` usw.). Diese Regeln nicht aufweichen; neue geheime Dateien nie mit `git add -f` erzwingen.
- Vor jedem Git- oder gh-Befehl kurz sagen, was er tut und was ich selbst tun muss (z. B. Anmeldung bei GitHub).
- Anmeldung bei GitHub (`gh auth login`) mache ich selbst; keine Passwörter oder Tokens in Dateien oder Befehle schreiben.
- Supabase: Der Publishable Key (`sb_publishable_…`) und die Project URL dürfen in die Website und ins Repository (`website/js/supabase-config.js`); geschützt wird über RLS und Rechte in `supabase/schema.sql`. Der Secret Key (`sb_secret_…`) und das Datenbank-Passwort kommen nie in die Website, nie ins Repository, in keine Datei des Projekts, nie in den Browser und nie in den Chat. Vor jedem Commit das Projekt nach `sb_secret_` durchsuchen.

## Datenmodell
- Änderungen am Datenmodell immer zuerst in `docs/datenmodell.md` eintragen, dann erst im Code umsetzen (z. B. Produktliste in `js/app.js`).

## Ordnerstruktur (`website/`)
- `index.html`; `warenkorb.html`; `konto.html` (Anmelden, Registrieren, Mein Konto; `body.seite-konto`, noindex); `admin.html` (Verwaltung nur für die Rolle admin, nicht im Menü, noindex; `body.seite-admin`); `impressum.html`, `datenschutz.html` (Platzhalter, `body.seite-recht`); `bildnachweis.html` (Herkunft und Lizenz aller Bilder, `body.seite-recht`); `orientierung/` (reifegrad-test.html: kostenloser Test; potenzial-check.html: Angebotsseite KI-Startworkshop mit Beispielergebnis, Dateiname bleibt); `leistungen/` (index.html: Übersicht aller Pakete mit Preisen und den Zusatzleistungen, `#zusatz`); `404.html` („Seite nicht gefunden“, alle Pfade mit `/klarwerk-ai-shop/`, damit sie unter jeder Adresse lädt); `produkte/` (strategie.html, governance.html, automatisierung.html, agenten-bi.html, head-of-ai.html); `service/` (index.html, faq.html).
- Produktseiten: Inhalte (Enthalten, Sie erhalten, Ihre Mitwirkung) stehen nur dort, fest im HTML, `body.seite-produkt`. Laufzeit, Preis und Knöpfe („In den Warenkorb“, „Frage zum Paket?“ als Demo-Knopf) im Kaufkasten. Warenkorb-Schaltflächen tragen `data-id` (strategie, governance, automatisierung, agenten-bi, head-of-ai, startpaket, umsetzungspaket, komplettpaket); Maßgeblich für Namen, Preise und Laufzeiten ist die Tabelle `produkt` in Supabase (`supabase/seed.sql`); im Code stehen sie nur in der Produktliste in `js/app.js` (Preise in Cent, Rückfall ohne Datenbank), Preisänderungen also in Datenbank, `seed.sql`, Produktliste und HTML gleich halten; dort steht bei Bundles auch, welche Pakete sie enthalten (`pakete`), und die Laufzeit in Wochen für den Warenkorb (`dauer`). Bundle-Karten verlinken ihre Pakete; die Reihenfolge steht als Satz unter der Liste, „Keine Rechtsberatung“ bei jedem Bundle mit Governance.
- Produktseiten außerdem: Kurzname (Strategie, Governance, Automatisierung, Agenten & BI, Head of AI) über der Überschrift und als Kategorie auf den Karten; unter den drei Abschnitten die Hinweise zu laufenden Lizenz- und Betriebskosten (nicht im Preis: Automatisierung, Agenten & BI), zu Zusatzleistungen und der Link „Zahlung, Rücktritt und Kündigung“ auf `service/faq.html#konditionen` (die FAQ öffnet dort die Abschnitte mit `data-konditionen`); Vergleich mit dem Startworkshop nur auf strategie.html (`#vergleich`). Zeitumfang Head of AI: bis zu 6 Tage pro Monat, mindestens 3 Monate. Die Pakete 1 bis 4 haben festen Umfang und feste Laufzeit.
- Karten, Übersicht und Test nennen nur Leistungen, die auf der Produktseite stehen. Begriffe: „EU AI Act“, „Anwendungsfall“ (nicht „Use Case“), „Roadmap (Fahrplan)“ beim ersten Auftreten.
- `css/klarwerk.css`: die gesamte Gestaltung. Keine `<style>`-Blöcke und keine `style="…"` in den Seiten. Seitenspezifisches CSS steht als beschrifteter Abschnitt mit Körperklasse davor (`.seite-reifegrad`, `.seite-potenzial`).
- `js/app.js` (auf allen Seiten: Handy-Menü, Produktliste mit Preisen, Warenkorb-Speicher und Zähler, Warenkorb-Seite), `js/reifegrad-test.js`, `js/potenzial-check.js`. Einbindung im `<head>` mit `defer`, kein JavaScript in den Seiten. Jeder Code-Teil läuft nur, wenn sein Element existiert.
- Datenbank (Supabase): Startseite, Produktseiten und Warenkorb binden vor `app.js` `js/vendor/supabase-2.120.0.js` (supabase-js, feste Version, Lizenz in `js/vendor/LICENSE-supabase.txt`) und `js/supabase-config.js` ein. `app.js` (Abschnitt 4) lädt Preis, Laufzeit und Name aus der Tabelle `produkt`, nur aktive Produkte; Werte im HTML und in der Produktliste sind der Rückfall, Namen auf den Seiten bleiben aus dem HTML. Nicht aktive Produkte verschwinden (Karte) bzw. sind gesperrt (Produktseite). Kaufen („In den Warenkorb“, „Demo-Bestellung absenden“) ist gesperrt, bis die Datenbank geantwortet hat; ohne Antwort (Fehler, kein Zugang, 8 Sekunden) bleibt die Sperre mit Einblendung.
- Konto (Supabase Auth): `js/konto.js` auf konto.html, `js/admin.js` auf admin.html, supabase-js nur auf den Seiten, die es brauchen. Registrieren mit Vorname, Nachname, E-Mail, Passwort (mindestens 8 Zeichen); das Profil legt der Trigger an. Mein Konto: Name, E-Mail, Rolle, Adresse ändern, Abmelden. Die Rolle admin wird nur im SQL Editor vergeben. Verwaltung: Produkte (Preis, im Shop) ändern, Kundenkonten (Name, Ort, Rolle) lesen; nach jedem Speichern prüfen, ob genau eine Zeile geändert wurde. Kopf: Link „Anmelden“ / „Mein Konto“ links neben dem Warenkorb (Symbol und Wort; bis 560 px als Punkt im Menü vor „Erstgespräch“). Schutz liegt in RLS und Rechten, nicht in der Seite.
- Content-Security-Policy als `<meta http-equiv>` auf allen 18 Seiten, überall gleich: nur `'self'`, bei `connect-src` zusätzlich die eigene Supabase-Adresse. Neue Quellen nur nach Rückfrage.
- Versionsmarke: CSS und JS werden mit `?v=JJJJ-MM-TT` eingebunden (z. B. `klarwerk.css?v=2026-11-30`, bei weiteren Änderungen am selben Tag mit `-2`, `-3` …). Nach jeder Änderung an CSS oder JS die Marke auf allen 18 Seiten auf das aktuelle Datum setzen, damit Browser keine alte Datei aus dem Zwischenspeicher zeigen.
- `fonts/` (Source Sans 3, lokal) und `images/`.
- Jede Information gehört in genau einen Bereich.

## Gestaltung (Stil C „kontrastreich und kompakt“, freigegeben)
- Farben: Nachtblau #12284C (Logo, Kopf, Überschriften, dunkle Flächen), Petrolgrün #0B6B73 (nur Buttons und Links auf hellem Grund), Hellgrau #F4F6F8 (Hintergrund), Text #1A1A1A, Text leise #4A5568, Linie #D5DBE3, Demo-Leiste #FFD966 auf #1A1A1A, Teal #6FC2C9 (große Ziffern auf dunklem Grund), Hell auf dunkel #E1E8F4, Linie dunkel #2B4670, Hellblau #E4ECF7 (Kontaktbox, Bundle-Hinweis).
- Knopfregel: gefüllt ist nur die wichtigste Aktion (Petrolgrün, auf dunklem Grund weiß); alle weiteren Aktionen nur mit Rahmen.
- Auf dunklen Flächen sind die Hauptbuttons weiß mit nachtblauer Schrift.
- Eine Schrift: Source Sans 3, lokal aus `website/fonts`. Fließtext 16 px, Zeilenabstand mindestens 1,5, linksbündig, etwa 80 Zeichen pro Zeile. Nur sechs Schriftgrößen: 14, 16, 20, 28, 40, 56 px. Startüberschrift 56 px (bis 860 px: 40 px). Mindestschrift 14 px.
- Ecken 4 px, eckige Buttons, Karten mit 4-px-Balken oben, kurzer Balken über jeder h2.
- Inhaltsbreite 1100 px. Umbrüche bei 1100, 860 und 560 px. Produktkarten (Nutzenzeile, Häkchenliste, Laufzeit, Preis) ab 1001 px drei plus zwei, 861 bis 1000 px zwei Spalten (fünfte Karte über die volle Breite), bis 860 px eine Spalte; bis 560 px kompakt mit kleinem Bild und zugeklappten Leistungen. Tabellen bis 700 px als Karten.
- Kopf: bis 860 px Schaltfläche „Menü“ (oben rechts, neben dem Warenkorb), darüber Navigation wie gewohnt. Menü: Selbsttest, Leistungen, Service, Über uns und als letzter Punkt der Knopf „Erstgespräch“, alle führen zu Abschnitten der Startseite; auf der Startseite markiert das Menü den aktuellen Abschnitt.
- Kopf läuft beim Scrollen mit (sticky). Warenkorb als Link zu `warenkorb.html` (Symbol, Wort, Zahl im Kreis) auf allen 18 Seiten. Gespeichert wird in localStorage („klarwerk-warenkorb“, nur Kennung und Menge) und erst beim Klick auf „In den Warenkorb“. Jedes Paket und Bundle liegt höchstens einmal im Warenkorb, keine Leistung doppelt: Ein Bundle ersetzt enthaltene Artikel (Meldung in der Einblendung), schon Enthaltenes wird nicht zusätzlich aufgenommen („✓ Enthalten“), ältere Warenkörbe werden beim Lesen still bereinigt; Zähler = Anzahl der Artikel (Head of AI zählt als 1); bleibt nach Seitenwechsel und Neuladen. Gesperrter oder kaputter Speicher: Warenkorb leer, keine Fehlermeldung. Bis 560 px: Kopf in einer Zeile, Warenkorb nur als Symbol mit Zahl, Demo-Leiste in Kurzfassung.
- Rückmeldungen des Warenkorbs als kurze Einblendung (role="status") mit Link „Zum Warenkorb“, ab 861 px oben rechts, darunter unten; der Knopf zeigt kurz „✓ Hinzugefügt“. Kein Meldungskasten im Inhalt. Einzige Ausnahme: der Bundle-Hinweis auf der Warenkorb-Seite (hellblauer Kasten über der Artikelliste, Rahmenknopf), wenn die Artikel ein Bundle vollständig abdecken und zusammen mehr kosten (höchste Ersparnis zählt); getauscht wird nur auf Klick.
- Preise 28 px fett in Nachtblau; Bundles mit Häkchenliste und Etikett „Sie sparen … €“ (weiß auf Petrolgrün). Kein Bundle ist hervorgehoben: Der einzige empfohlene Einstieg ist der KI-Startworkshop.
- Alle Teamnamen sind erfunden (Geschäftsführung: Robin Falk). Anfragen sind nur simuliert: keine `mailto`-Links; Knöpfe mit `data-demo` zeigen die Einblendung „Demo: Ihre Anfrage wurde nicht versendet.“, Reifegrad-Test und Anfrageformular melden es auf der Seite.
- Team im Bereich „Über uns“ als gezeichnete Avatare `images/team-1..4.svg` (keine Fotos, leerer Alt-Text, Name steht darunter).
- Titelbild und Produktbilder: Fotos von Pexels (Titelbild 4 : 3, Produktbilder 16 : 9); Logo, Favicon, Team-Avatare und Symbole selbst erstellt.
- Startseite als Kundenreise: Kopf, Start (Nutzenversprechen, Hauptknopf „KI-Reifegrad-Test starten“ direkt zum Reifegrad-Test), Orientierung (Schritt 1 mit Textlink „Test starten“), Link „Alle Pakete im Vergleich“ über den fünf Produktkarten, Bundles, Service (Kurztext mit Links; der Ablauf steht nur auf der Service-Seite), Über uns, Kontakt (helle Kontaktbox), Fußbereich. Das Beispielergebnis (erfundener Musterbericht) steht auf der Workshop-Seite (potenzial-check.html#beispiel).
- Reifegrad-Ergebnis: Stufe, dann Empfehlung mit genau einem gefüllten Knopf (Paket, Startworkshop oder Erstgespräch), dann Balken, dann Senden, Kopieren und Zurücksetzen mit Rahmen.

## Pflichten
- Nichts von fremden Servern laden: keine Schriften, Skripte, Bilder oder externen Links. Einzige Ausnahme: Datenabfragen an die eigene Supabase-Adresse (Project URL). Fremder Code nur als Datei im Projekt, mit fester Version und Lizenz, nie über ein CDN.
- WCAG AA: Text mindestens 4,5 : 1, Bedienelemente 3 : 1. Bilder mit Alternativtext. Alles per Tastatur bedienbar, Fokus sichtbar.
- Bei 320 px Breite nichts seitlich scrollen. Tippflächen mindestens 24 × 24 px (Menü-Schaltfläche 44 × 44 px).
- Oben auf jeder Seite der Hinweis „Demo-Shop: keine echten Bestellungen“ (B2B, Preise netto).
- Preise netto, großer Preis mit kleinem Hinweis „zzgl. MwSt.“, sonst nichts Kleingedrucktes am Preis.
- Keine Bezahlfunktion: „In den Warenkorb“ zeigt nur eine Bestätigung. Die Warenkorb-Seite zeigt die Artikel (Festpreis mit Laufzeit; nur bei Head of AI Monate mit −/+, mindestens 3) und rechts den Kasten „Zusammenfassung“ mit Zwischensumme netto, 19 % MwSt. (in Cent, kaufmännisch gerundet) und Gesamtbetrag (liegen Pakete und Head of AI zusammen darin, stehen davor „Pakete (einmalig)“ und „Head of AI, n Monate“) sowie über dem Knopf den Link zu Zahlung, Rücktritt und Kündigung; unter der Artikelliste das Formular „Rechnungsangaben“ (Firma, Vorname, Nachname, E-Mail, Adresse, Land; Hinweis „Bitte nur erfundene Angaben“; angemeldet vorausgefüllt, Name und E-Mail aus dem Konto); „Demo-Bestellung absenden“ speichert eine Demo-Bestellung über die Datenbankfunktion `bestellung_anlegen` (auch als Gast, Preise rechnet die Datenbank, Bestellgrenzen in `supabase/schema.sql`), zeigt die Bestellnummer und leert den Warenkorb; es wird nichts geliefert oder bezahlt. Gast-Bestellungen löscht ein pg_cron-Auftrag nach 30 Tagen.
- Impressum und Datenschutzerklärung bleiben Platzhalter (eigene Seiten, im Fußbereich jeder Seite verlinkt); die Datenschutzseite nennt zusätzlich die Speicherung im Browser.
- Shop-Texte kurz, sachlich, freundlich; Kunden mit „Sie“ ansprechen.

## Bilder
- Nur Fotos mit freier Lizenz (bisher Pexels) oder selbst erstellte Grafiken. Keine erkennbaren Personen, keine lesbaren Marken oder Logos, Fotograf muss genannt sein (kein Sammelkonto).
- Jedes fremde Bild steht vor dem Einbau in `docs/Bildliste.md` (Datei, Seite, Quelle, Urheber, Lizenz, Bedingungen, Änderungen, Alternativtext, Abgerufen am) und auf der Seite `bildnachweis.html`. Diese Seite ist im Fußbereich jeder Seite verlinkt.
- Originale und Lizenz-Nachweise (PDF der Bild- und Lizenzseite) liegen in `bilder-original/`; der Ordner ist in `.gitignore` und kommt nie ins Repository.
- Format: WebP, doppelte Anzeigebreite (1200 px breit), höchstens 300 KB, ohne Standort- und EXIF-Daten. Seitenverhältnis passend zum Layout zuschneiden.
- Im HTML: aussagekräftiger Alternativtext (rein schmückende Bilder `alt=""`), `width` und `height`, `loading="lazy"` für alles unterhalb des ersten sichtbaren Bereichs; das Titelbild lädt sofort (`fetchpriority="high"`).
- Bilder liegen in `website/images/` und werden nie von fremden Servern geladen.

## Vorschau
- Lokaler Server: `node .claude/vorschau-server.js` → http://127.0.0.1:8000 (nur lokal, keine Zusatzpakete).
