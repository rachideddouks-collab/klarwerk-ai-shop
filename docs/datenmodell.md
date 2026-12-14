# Datenmodell – Klarwerk AI (Demo-Shop)

Stand: 14.12.2026. Alles ist erfunden: keine echten Firmen-, Personen- oder Kundendaten.
Datenbank: Supabase (PostgreSQL). Die Anmeldung übernimmt Supabase Auth. Gezählt wird die Nutzung nur nach
Einwilligung (siehe „Statistik (Webanalyse)“).
Umsetzung in `supabase/schema.sql` (Tabellen, Regeln, Rechte) und `supabase/seed.sql` (Produkte).

Änderungen am Datenmodell werden immer zuerst hier eingetragen, dann im Code umgesetzt
(z. B. `supabase/schema.sql` oder die Produktliste in `website/js/app.js`).

## Überblick

| Tabelle | Zweck |
|---|---|
| `firma` | Kunde (B2B): das bestellende Unternehmen |
| `profiles` | Angemeldete Person (Ansprechpartner oder Admin), eine Zeile je Anmeldung in `auth.users` |
| `produkt` | Pakete, Bundles und das Monatspaket Head of AI |
| `bundle_inhalt` | Welche Pakete ein Bundle enthält (löst Produkt n : m Produkt auf) |
| `bestellung` | Kopf einer Bestellung mit Beträgen, Kontakt und Rechnungsadresse zum Kaufzeitpunkt (auch von Gästen ohne Konto) |
| `bestellposition` | Einzelne Artikel einer Bestellung (löst Bestellung n : m Produkt auf) |
| `ereignis` | Ein gezähltes Ereignis der Statistik (z. B. Seite aufgerufen), nur nach Einwilligung, ohne Personenbezug |
| `chat_protokoll` | Eine Zeile je Antwort des Chat-Assistenten: Tokens, Kosten, Status (seit 09.12.2026) |
| `kontaktanfrage` | Anfrage an das Team aus dem Chat-Formular: Name, E-Mail, Anliegen (seit 11.12.2026, nur lokale Vorschau) |
| `faq` | Fragen und Antworten der Seite „Fragen und Antworten“, im Admin-Bereich pflegbar (seit 14.12.2026) |
| `aktionsbanner` | Zeitlich befristeter Hinweistext auf der Startseite, im Admin-Bereich pflegbar (seit 14.12.2026) |

`auth.users` ist die Anmeldetabelle von Supabase (E-Mail, Passwort-Hash). Sie gehört nicht zu unserem
Modell, `profiles` verweist nur darauf.

Begriffe:
- **PK (Primärschlüssel):** Wert, der eine Zeile eindeutig kennzeichnet.
- **FK (Fremdschlüssel):** Verweis auf den Primärschlüssel einer anderen Tabelle.
- **UK (eindeutig):** Wert darf in der Tabelle nur einmal vorkommen.
- **RLS (Row Level Security):** Zeilenschutz; Regeln (Policies) legen fest, wer welche Zeilen sieht oder ändert.

Grundregeln:
- **Geld:** immer in Cent als `INTEGER`, netto (wie in `app.js`).
- **Zeit:** immer `TIMESTAMPTZ`, also mit Zeitzone.
- **PLZ:** immer `TEXT`, damit führende Nullen erhalten bleiben.
- **Keine Passwörter in eigenen Tabellen.** Sie liegen nur als Hash in `auth.users` (Supabase Auth).

## Tabellen

### firma

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| firma_id | INTEGER | PK, automatisch | 1 |
| name | TEXT | NOT NULL | Muster Metallbau GmbH |
| ust_id | TEXT | optional, UK | DE123456789 |
| angelegt_am | TIMESTAMPTZ | NOT NULL, Standard jetzt | 2026-12-01 10:15:00+01 |

Die Adresse steht seit 02.12.2026 im Profil, nicht mehr bei der Firma (siehe `profiles`).
Firmen legt nur der Admin im SQL Editor an.

### profiles

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| id | UUID | PK, FK → auth.users, ON DELETE CASCADE | 3f2b…-…-9c1e |
| firma_id | INTEGER | optional, FK → firma, ON DELETE RESTRICT; ordnet der Admin im SQL Editor zu | 1 |
| vorname | TEXT | optional (aus der Registrierung, sonst leer), höchstens 200 Zeichen | Jana |
| nachname | TEXT | optional (aus der Registrierung, sonst leer), höchstens 200 Zeichen | Kröger |
| email | TEXT | Kopie aus `auth.users` bei der Registrierung, nicht änderbar; leer nur bei Anmeldung ohne E-Mail | j.kroeger@muster-metallbau.example |
| funktion | TEXT | optional, Aufgabe in der Firma | Leitung IT |
| strasse | TEXT | optional, höchstens 200 Zeichen | Werkstraße 12 |
| plz | TEXT | optional, höchstens 20 Zeichen | 09111 |
| ort | TEXT | optional, höchstens 200 Zeichen | Chemnitz |
| land | TEXT | NOT NULL, 2 Großbuchstaben (ISO), Standard „DE“ | DE |
| rolle | TEXT | NOT NULL, nur `kunde` oder `admin`, Standard `kunde`; nur im SQL Editor änderbar | kunde |
| angelegt_am | TIMESTAMPTZ | NOT NULL, Standard jetzt | 2026-12-01 10:16:00+01 |

Warum `firma_id`, Name und Adresse leer sein dürfen: Das Profil entsteht automatisch beim Registrieren.
Dort gibt es noch keine Firma und nicht immer einen Namen; die Registrierung darf daran nicht scheitern.

Warum die Adresse im Profil steht: Jede Person pflegt sie selbst, auch ohne zugeordnete Firma, und
niemand überschreibt die Adresse anderer Ansprechpartner. Arbeiten zwei Personen bei derselben Firma,
steht die Adresse zweimal da (bewusste Entscheidung für einen kleinen Demo-Shop).

### produkt

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| produkt_id | TEXT | PK, gleiche Kennung wie `data-id` und `app.js` | strategie |
| art | TEXT | NOT NULL, nur `paket`, `bundle`, `monatspaket` | paket |
| kurzname | TEXT | NOT NULL | Strategie |
| name | TEXT | NOT NULL | Conversational AI & Digital Analytics Strategy |
| preis_cent | INTEGER | NOT NULL, >= 0; bei `monatspaket` Preis pro Monat | 520000 |
| laufzeit_wochen | INTEGER | > 0; leer genau bei `monatspaket` | 4 |
| min_menge | INTEGER | NOT NULL, >= 1; Head of AI: 3 (Monate) | 1 |
| aktiv | BOOLEAN | NOT NULL, Standard true | true |

Startdaten (aus den Produktseiten und `website/js/app.js`, in `supabase/seed.sql`; die Datei fügt nur
fehlende Zeilen ein und überschreibt keine Änderungen des Admins):

| produkt_id | art | preis_cent | laufzeit_wochen | min_menge |
|---|---|---|---|---|
| strategie | paket | 520000 | 4 | 1 |
| governance | paket | 590000 | 4 | 1 |
| automatisierung | paket | 890000 | 5 | 1 |
| agenten-bi | paket | 1190000 | 6 | 1 |
| head-of-ai | monatspaket | 690000 | – | 3 |
| startpaket | bundle | 1060000 | 8 | 1 |
| umsetzungspaket | bundle | 1980000 | 11 | 1 |
| komplettpaket | bundle | 3000000 | 19 | 1 |

### bundle_inhalt

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| bundle_id | TEXT | PK (zusammen mit paket_id), FK → produkt, ON DELETE CASCADE; muss `art = bundle` sein | startpaket |
| paket_id | TEXT | PK (zusammen mit bundle_id), FK → produkt, ON DELETE RESTRICT; muss `art = paket` sein | strategie |

Startdaten: startpaket → strategie, governance; umsetzungspaket → automatisierung, agenten-bi;
komplettpaket → strategie, governance, automatisierung, agenten-bi.
Die Ersparnis eines Bundles wird nicht gespeichert, sie ergibt sich aus den Einzelpreisen.
Ein Bundle enthält nur Pakete, keine anderen Bundles.

### bestellung

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| bestellung_id | INTEGER | PK, automatisch, beginnt bei 1001 | 1001 |
| profile_id | UUID | optional, FK → profiles, ON DELETE RESTRICT; leer bei Gast-Bestellungen; die Firma ergibt sich über das Profil | 3f2b…-…-9c1e |
| bestellt_am | TIMESTAMPTZ | NOT NULL, Standard jetzt | 2026-12-01 14:02:00+01 |
| status | TEXT | NOT NULL, nur `eingegangen`, `bestaetigt`, `in_arbeit`, `abgeschlossen`, `storniert` | eingegangen |
| kontakt_vorname | TEXT | NOT NULL, Kopie beim Kauf, höchstens 200 Zeichen | Jana |
| kontakt_nachname | TEXT | NOT NULL, Kopie beim Kauf, höchstens 200 Zeichen | Kröger |
| kontakt_email | TEXT | NOT NULL, Kopie beim Kauf, höchstens 254 Zeichen, E-Mail-Format | j.kroeger@muster-metallbau.example |
| rechnung_firmenname | TEXT | NOT NULL, Kopie beim Kauf | Muster Metallbau GmbH |
| rechnung_strasse | TEXT | NOT NULL, Kopie beim Kauf | Werkstraße 12 |
| rechnung_plz | TEXT | NOT NULL, Kopie beim Kauf | 09111 |
| rechnung_ort | TEXT | NOT NULL, Kopie beim Kauf | Chemnitz |
| rechnung_land | TEXT | NOT NULL, Kopie beim Kauf, 2 Großbuchstaben (ISO) | DE |
| zwischensumme_cent | INTEGER | NOT NULL, >= 0, Summe der Positionen netto | 3130000 |
| mwst_satz | INTEGER | NOT NULL, 0 bis 100, Prozent zum Kaufzeitpunkt | 19 |
| mwst_cent | INTEGER | NOT NULL, >= 0, kaufmännisch gerundet | 594700 |
| gesamt_cent | INTEGER | NOT NULL, = zwischensumme_cent + mwst_cent | 3724700 |

### bestellposition

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| bestellung_id | INTEGER | PK (zusammen mit position_nr), FK → bestellung, ON DELETE CASCADE | 1001 |
| position_nr | INTEGER | PK (zusammen mit bestellung_id), >= 1 | 2 |
| produkt_id | TEXT | FK → produkt, NOT NULL, ON DELETE RESTRICT; je Bestellung nur einmal (UK mit bestellung_id) | head-of-ai |
| produktname | TEXT | NOT NULL, Kopie beim Kauf | Strategic AI Business Management (Head of AI) |
| menge | INTEGER | NOT NULL, >= `min_menge` des Produkts; Paket/Bundle: 1; Head of AI: Monate | 3 |
| einzelpreis_cent | INTEGER | NOT NULL, >= 0, Kopie beim Kauf | 690000 |
| laufzeit_wochen | INTEGER | Kopie beim Kauf; leer bei Head of AI | – |

Rechnungs- und Kontaktangaben: höchstens 200 Zeichen, PLZ höchstens 20 Zeichen.
Bei angemeldeten Kunden stammen Name und E-Mail aus dem Profil; Firma und Rechnungsadresse gibt der Kunde beim Bestellen an
(vorausgefüllt aus „Mein Konto“). Gäste geben alles selbst ein.

Beispiel Bestellung 1001: Position 1 Startpaket (1 × 1.060.000 Cent), Position 2 Head of AI
(3 × 690.000 Cent) → Zwischensumme 3.130.000 Cent, MwSt. 594.700 Cent, gesamt 3.724.700 Cent.

### ereignis

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| ereignis_id | BIGINT | PK, fortlaufend (identity) | 52 |
| name | TEXT | NOT NULL, nur `page_view`, `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart`, `purchase` | add_to_cart |
| pfad | TEXT | NOT NULL, beginnt mit `/`, höchstens 200 Zeichen; nur der Pfad, ohne Domain, `?…` und `#…` | /klarwerk-ai-shop/produkte/strategie.html |
| produkt_id | TEXT | optional, FK → produkt, ON DELETE SET NULL; Pflicht bei `view_item`, `add_to_cart`, `remove_from_cart`, sonst leer | strategie |
| besuch_id | UUID | NOT NULL, Zufallswert je Besuch (Browser-Tab), keine Verbindung zu Konto oder Person | 7c1e…-…-a4d2 |
| variante | TEXT | optional, nur `A` oder `B`; Testvariante des A/B-Tests, leer, wenn kein Test läuft | B |
| erfasst_am | TIMESTAMPTZ | NOT NULL, setzt die Datenbank (Zeitpunkt des Eintrags) | 2026-12-04 10:15 |

Es gibt bewusst keine Spalten für Namen, E-Mail, IP-Adresse, Konto-ID, Eingaben oder Bestellnummer.

### chat_protokoll

Eine Zeile je Antwort des Chat-Assistenten (seit 09.12.2026). Schreibt nur die Funktion `chat` (Supabase Edge Function) mit dem Server-Zugang. Seit Tag 54 (Teil C) liest der Admin in der Verwaltung (Tab „Chat“) alle Spalten außer `frage` und `antwort` (Spaltenrecht plus RLS-Richtlinie `ist_admin()`); Frage und Antwort bleiben nur im Supabase-Dashboard lesbar (Datensparsamkeit: für Kosten und Fehler nicht nötig). Keine Verbindung zu anderen Tabellen.

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| protokoll_id | BIGINT | PK, fortlaufend (identity) | 17 |
| erfasst_am | TIMESTAMPTZ | NOT NULL, setzt die Datenbank | 2026-12-09 14:02 |
| gespraech_id | UUID | NOT NULL, Zufallswert je Gespräch im Browser; nach dem Neuladen neu; keine Verbindung zu Konto oder Person | 3f9a…-…-01bc |
| frage_nr | SMALLINT | NOT NULL, 1 bis 99, Nummer der Frage im Gespräch | 2 |
| seite | TEXT | optional, nur der Pfad, beginnt mit `/`, höchstens 200 Zeichen | /klarwerk-ai-shop/produkte/governance.html |
| geraet | TEXT | NOT NULL, nur `handy` oder `desktop` | desktop |
| modell | TEXT | NOT NULL | claude-haiku-5-5 |
| anweisung_version | TEXT | NOT NULL, Version aus `docs/chatbot-regeln.md`; `vorschlag-v1` bei Antwortvorschlägen der Verwaltung (Seite `/admin.html`, ohne Frage und Antwort) | v4 |
| status | TEXT | NOT NULL, nur `ok`, `abgelehnt` (von der Funktion, ohne Claude), `fehler` | ok |
| fehlercode | TEXT | optional, z. B. `zu_lang`, `claude_401`, `claude_guthaben` | – |
| tokens_ein | INTEGER | optional, ≥ 0, Eingabe-Tokens laut Claude | 2950 |
| tokens_aus | INTEGER | optional, ≥ 0, Ausgabe-Tokens laut Claude | 85 |
| kosten_usd | NUMERIC(10,6) | optional, ≥ 0; Haiku 5.5: 0,10 $ je 1 Mio. Eingabe-, 0,50 $ je 1 Mio. Ausgabe-Tokens | 0.000338 |
| antwortzeit_ms | INTEGER | NOT NULL, ≥ 0, Zeit in der Funktion | 1240 |
| frage | TEXT | optional, höchstens 500 Zeichen; E-Mail, Telefon und IBAN ersetzt; nach 30 Tagen geleert | Was kostet [E-MAIL] das Paket? |
| antwort | TEXT | optional; E-Mail, Telefon und IBAN ersetzt; nach 30 Tagen geleert | Das Governance-Paket kostet … |

Es gibt bewusst keine Spalten für IP-Adresse, Konto-ID, Namen oder Browserkennung. Ersetzt werden E-Mail-Adressen (`[E-MAIL]`), Telefonnummern (`[TELEFON]`) und IBAN (`[IBAN]`), bevor die Frage an Claude geht und bevor sie gespeichert wird. Die Kontaktadresse des Shops (`kontakt@klarwerk-ai.example`) bleibt stehen.

### kontaktanfrage

Eine Zeile je Anfrage aus dem Kontaktformular im Chatfenster (seit 11.12.2026, Kursaufgabe Tag 54). Schreibt nur die Funktion `chat` mit dem Server-Zugang, und nur für Anfragen aus der lokalen Vorschau (127.0.0.1, localhost): Öffentlich ist das Speichern abgeschaltet wie das Bestellen, solange Impressum und Datenschutzerklärung Platzhalter haben. Keine Verbindung zu anderen Tabellen; `gespraech_id` ist derselbe Zufallswert wie im `chat_protokoll`. Gelöscht wird jede Anfrage 30 Tage nach Eingang (pg_cron). Der Admin liest alle Anfragen in der Verwaltung (Tab „Anfragen“) und ändert nur `status` (offen ↔ erledigt); anlegen und löschen kann er nicht.

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| anfrage_id | BIGINT | PK, fortlaufend (identity) | 4 |
| erfasst_am | TIMESTAMPTZ | NOT NULL, setzt die Datenbank | 2026-12-11 10:20 |
| gespraech_id | UUID | NOT NULL, Gesprächskennung aus dem Chatfenster | 3f9a…-…-01bc |
| seite | TEXT | optional, nur der Pfad, beginnt mit `/`, höchstens 200 Zeichen | /klarwerk-ai-shop/ |
| name | TEXT | NOT NULL, 2 bis 100 Zeichen | Jana Kröger |
| email | TEXT | NOT NULL, höchstens 200 Zeichen, Form `name@domain.endung` | j.kroeger@muster-metallbau.example |
| anliegen | TEXT | NOT NULL, 10 bis 1000 Zeichen | Ich möchte über ein Angebot für zwei Standorte sprechen. |
| status | TEXT | NOT NULL, nur `offen` oder `erledigt`, Standard `offen` | offen |

Grenzen prüft die Funktion vor dem Speichern: höchstens 3 Anfragen je Gespräch und 50 je Tag für den ganzen Shop. Die Anfrage geht nicht an Claude.

### faq

Mini-CMS für die Seite `service/faq.html` (seit 14.12.2026, Tag 56). Bisher stand jede Frage fest im HTML;
jetzt pflegt der Admin sie im Verwaltungsbereich, die Seite liest nur veröffentlichte Fragen aus der Datenbank.
Es gibt bisher nur die Rolle `admin` (keine eigene Rolle „Redaktion“), darum pflegt und veröffentlicht vorerst
dieselbe Person.

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| faq_id | BIGINT | PK, fortlaufend (identity) | 1 |
| frage | TEXT | NOT NULL, höchstens 200 Zeichen | Kann ich Pakete kombinieren? |
| antwort | TEXT | NOT NULL; reiner Text, kein HTML (siehe „Sicher anzeigen“) | Ja. Zum Einstieg empfehlen wir … |
| reihenfolge | INTEGER | NOT NULL, bestimmt die Anzeigereihenfolge | 10 |
| ist_kondition | BOOLEAN | NOT NULL, Standard false | true |
| status | TEXT | NOT NULL, nur `entwurf` oder `veroeffentlicht`, Standard `entwurf` | veroeffentlicht |
| angelegt_am | TIMESTAMPTZ | NOT NULL, Standard jetzt | 2026-12-14 09:00+01 |
| geaendert_am | TIMESTAMPTZ | NOT NULL, Standard jetzt, bei jeder Änderung aktualisiert (Trigger) | 2026-12-14 09:00+01 |

Warum `ist_kondition`: Die Produktseiten verlinken auf `service/faq.html#konditionen` zu „Zahlung, Rücktritt und
Kündigung“ (siehe `CLAUDE.md`); die Seite öffnet dort bisher die `<details>`-Elemente mit `data-konditionen`
automatisch. Diese Markierung muss beim Umzug in die Datenbank erhalten bleiben, sonst bricht der bestehende Link.
Die Website setzt `data-konditionen` beim Rendern selbst und vergibt dem ersten so markierten Eintrag `id="konditionen"`.

Anzeigen: Nur Fragen mit `status = veroeffentlicht`, sortiert nach `reihenfolge`. Entwürfe sieht nur der Admin
im Verwaltungsbereich.

### aktionsbanner

Zeitlich befristeter Hinweistext, z. B. für Aktionen oder Neuheiten (seit 14.12.2026, Tag 56). Vorschlag aus dem
Aufgabenblatt Tag 56; bisher gibt es auf der Startseite keinen solchen Banner.

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| banner_id | BIGINT | PK, fortlaufend (identity) | 1 |
| text | TEXT | NOT NULL, höchstens 200 Zeichen | Nur im Dezember: KI-Reifegrad-Test in 10 Minuten |
| link | TEXT | optional, relativer Pfad ohne führendes „/“ (wie von `index.html` aus verlinkt), höchstens 200 Zeichen | orientierung/reifegrad-test.html |
| sichtbar_von | TIMESTAMPTZ | NOT NULL | 2026-12-01 00:00+01 |
| sichtbar_bis | TIMESTAMPTZ | NOT NULL, > sichtbar_von | 2026-12-31 23:59+01 |
| status | TEXT | NOT NULL, nur `entwurf` oder `veroeffentlicht`, Standard `entwurf` | veroeffentlicht |
| angelegt_am | TIMESTAMPTZ | NOT NULL, Standard jetzt | 2026-12-14 09:00+01 |

Warum `link` kein führendes „/“ haben darf: Der Shop läuft auf GitHub Pages im Unterordner `/klarwerk-ai-shop/`.
Ein Pfad mit führendem „/“ würde als `<a href>` am Domain-Root ansetzen und am Unterordner vorbeizeigen
(dasselbe Problem, das `website/404.html` mit vollen Pfaden umgeht). Der Banner erscheint nur auf `index.html`,
darum reicht ein Pfad relativ dazu, z. B. `orientierung/reifegrad-test.html`.

Anzeigen: Der Banner erscheint nur, wenn `status = veroeffentlicht` und die aktuelle Zeit zwischen `sichtbar_von`
und `sichtbar_bis` liegt. Gibt es mehrere gültige Banner gleichzeitig, zeigt die Website den mit der frühesten
`sichtbar_bis` (läuft zuerst ab); dass redaktionell immer nur einer veröffentlicht ist, prüft die Datenbank
bewusst nicht technisch (kleiner Demo-Shop, Admin behält die Übersicht selbst).

## Regeln, die ein Fremdschlüssel allein nicht prüft

Diese Regeln prüft die Datenbank selbst mit Triggern (automatisch ausgeführten Funktionen):
- In `bundle_inhalt` muss `bundle_id` ein Produkt mit `art = bundle` und `paket_id` eines mit `art = paket` sein.
- In `bestellposition` muss `menge` mindestens die `min_menge` des Produkts sein (Head of AI: 3 Monate);
  Pakete und Bundles haben genau die Menge 1.

## Bestellen (auch als Gast)

**Abgeschaltet seit 08.12.2026** (Design-UX-Bild-Audit, Punkt C1): Der Shop ist über GitHub Pages öffentlich
erreichbar, Impressum und Datenschutzerklärung sind aber Platzhalter. Damit dort keine personenbezogenen Daten
mehr gespeichert werden, hat niemand mehr das Recht `execute` auf `bestellung_anlegen` (weder `anon` noch
`authenticated`), und das Registrieren ist in Supabase Auth ausgeschaltet. Die Website zeigt statt des Formulars
„Rechnungsangaben“ einen Hinweis (`BESTELLEN_AKTIV = false` in `js/app.js`) und statt des Formulars
„Neu registrieren“ einen Hinweis auf `konto.html`. Ausnahme für Vorführungen: In der lokalen Vorschau (127.0.0.1, localhost) zeigt die Website das Formular; Bestellungen nimmt die Datenbank nur an, wenn `execute` vorübergehend an `authenticated` vergeben ist (nur angemeldet, Gäste und Registrieren bleiben gesperrt), danach wird es wieder entzogen. Wieder einschalten: Recht zurückgeben (siehe
`supabase/schema.sql`, Abschnitt 9), Registrieren in Supabase Auth erlauben, Schalter und Formular in der Website
zurücksetzen. Die Beschreibung unten gilt für den eingeschalteten Zustand.

Bestellungen entstehen nur über die Datenbankfunktion `bestellung_anlegen(artikel, kontakt)`. Besucher und
angemeldete Kunden dürfen sie aufrufen, aber nicht direkt in `bestellung` oder `bestellposition` schreiben.
Die Funktion
- nimmt je Artikel nur Kennung und Menge entgegen (höchstens 8 Artikel); Preise, Namen, Laufzeiten, MwSt.-Satz
  (19 %) und Summen rechnet sie selbst aus `produkt`. Mitgeschickte Preise werden ignoriert.
- akzeptiert nur aktive Produkte, jedes höchstens einmal und keine Leistung doppelt (kein Bundle zusammen mit
  einem enthaltenen Paket oder einem Bundle, das ganz darin steckt). Head of AI: 3 bis 99 Monate, sonst Menge 1.
- prüft Pflichtangaben, Längen, E-Mail-Format und Ländercode.
- setzt bei Angemeldeten `profile_id` auf die eigene Kennung und übernimmt Name und E-Mail aus dem Profil;
  bei Gästen bleibt `profile_id` leer.
- begrenzt Missbrauch: höchstens 3 Bestellungen je E-Mail-Adresse und Stunde, höchstens 30 Gast-Bestellungen
  je Stunde und höchstens 100 Bestellungen je Stunde insgesamt (auch mit Konto, gegen viele neu angelegte Konten).
- gibt nur die neue Bestellnummer zurück und verrät nichts über andere Bestellungen.

Gast-Bestellungen werden nach 30 Tagen automatisch gelöscht (Demo-Shop; geplanter Auftrag mit `pg_cron`).
Bestellungen von Kunden mit Konto bleiben.

## Statistik (Webanalyse)

Fragen, die die Statistik beantwortet:
- Wie viele Besuche hat der Shop, und wie viele davon legen etwas in den Warenkorb oder bestellen?
- An welcher Stelle zwischen Besuch und Bestellung springen die meisten ab?
- Welche Pakete werden oft angesehen, aber selten in den Warenkorb gelegt oder wieder entfernt?

Einwilligung:
- Ein Banner fragt mit „Ablehnen“ und „Annehmen“ (gleich groß). Die Wahl steht im Browser (localStorage,
  Schlüssel `klarwerk-einwilligung`, Wert `ja` oder `nein`). Vor dem Ja wird nichts gesendet.
- Nach dem Ja erzeugt der Browser je Besuch eine Zufallskennung `besuch_id` im sessionStorage (wird beim
  Schließen des Tabs gelöscht). Sie ist mit keinem Konto und keiner Bestellung verbunden.
- „Datenschutz-Einstellungen“ im Fußbereich öffnet das Banner erneut. Nach „Ablehnen“ wird nichts mehr gesendet
  und `besuch_id` sowie `klarwerk-variante` gelöscht. Warenkorb und Bestellen funktionieren in beiden Fällen gleich.

Ereignisse und wann sie entstehen:

| Ereignis | Wann | produkt_id |
|---|---|---|
| `page_view` | jede Seite beim Aufruf | – |
| `view_item` | Produktseite beim Aufruf (zusätzlich zu `page_view`) | ja |
| `add_to_cart` | „In den Warenkorb“, nur wenn der Artikel wirklich aufgenommen wird (nicht bei „✓ Enthalten“); auch „Als … übernehmen“ im Warenkorb (für das Bundle) | ja |
| `remove_from_cart` | Artikel auf der Warenkorb-Seite entfernt; nicht beim Bundle-Tausch, nicht beim Leeren nach der Bestellung | ja |
| `view_cart` | Warenkorb-Seite beim Aufruf | – |
| `purchase` | Demo-Bestellung erfolgreich gespeichert (ohne Bestellnummer und Betrag) | – |

Monate bei Head of AI (−/+) ändern nur die Menge und werden nicht gezählt.

Eintragen nur über die Datenbankfunktion `ereignis_erfassen(name, pfad, produkt_id, besuch_id, variante)`. Besucher und
angemeldete Kunden dürfen sie aufrufen, aber nicht direkt in `ereignis` schreiben. Die Funktion
- prüft Name, Pfad, Produktkennung (muss es geben) und `besuch_id`; ungültige Ereignisse werden verworfen.
  `variante` darf nur `A`, `B` oder leer sein, sonst wird sie leer gespeichert.
- setzt `erfasst_am` selbst.
- speichert nichts, wenn ein Admin angemeldet ist (Admin wird nicht gezählt).
- begrenzt Missbrauch: höchstens 200 Ereignisse je `besuch_id` und Stunde, höchstens 10.000 Ereignisse je Stunde
  insgesamt; darüber wird still verworfen.
- gibt nichts zurück und verrät nichts über andere Ereignisse.

Ereignisse werden nach 30 Tagen automatisch gelöscht (geplanter Auftrag mit `pg_cron`).

Kennzahlen (rechnet die Datenbank in der Funktion `statistik(tage)`, nur für Admins; Zeitraum 7 oder 30 Tage).
Gezählt wird je Besuch, also je `besuch_id`:

| Kennzahl | Berechnung |
|---|---|
| Besuche | Besuche mit mindestens einem Ereignis |
| Warenkorb-Quote | Besuche mit `add_to_cart` ÷ Besuche |
| Bestellquote | Besuche mit `purchase` ÷ Besuche |
| Abbruch im Warenkorb | Besuche mit `view_cart`, aber ohne `purchase` ÷ Besuche mit `view_cart` |

Trichter: Besuch → Produkt angesehen (`view_item`) → In den Warenkorb (`add_to_cart`) → Warenkorb angesehen
(`view_cart`) → Bestellung (`purchase`), jeweils als Anzahl Besuche.

Je Produkt: Aufrufe (`view_item`), in den Warenkorb gelegt (`add_to_cart`), entfernt (`remove_from_cart`), jeweils als
Anzahl Ereignisse; alle Produkte, sortiert nach Aufrufen.

`statistik(tage)`: nur für Admins (sonst Fehler „Kein Zugriff“), `tage` von 1 bis 30 (sonst „Zeitraum ungültig“).
Eine Trichterstufe zählt die Besuche, in denen das Ereignis mindestens einmal vorkam, unabhängig von der Reihenfolge.
Rückgabe als JSON: `besuche`, `produkt`, `warenkorb`, `warenkorb_angesehen`, `warenkorb_ohne_bestellung`, `bestellung`
und `produkte` (je Produkt `produkt_id`, `kurzname`, `art`, `aufrufe`, `hinzugefuegt`, `entfernt`) sowie `je_variante`
(je Variante A und B: `besuche`, `warenkorb`, `bestellung`; nur Besuche mit Variante). Die Website rechnet daraus nur
noch die Prozentwerte.

### A/B-Test

Getestet wird je eine Änderung gegen den bisherigen Shop. Aktueller Test (Konzept Tag 51): Variante A ist der Kaufkasten
wie bisher, Variante B zeigt auf den fünf Produktseiten nur „In den Warenkorb“ (ohne „Frage zum Paket?“).
Hauptkennzahl ist die Warenkorb-Quote, Leitplanke die Bestellquote.

- Zugeteilt wird erst nach „Annehmen“: Der Browser würfelt einmal 50 : 50 und merkt sich das Ergebnis im localStorage
  (Schlüssel `klarwerk-variante`, Wert `A` oder `B`), damit Wiederkehrer dieselbe Variante sehen.
- Jedes Ereignis wird mit seiner Variante gespeichert (`ereignis.variante`).
- Ohne Einwilligung, nach „Ablehnen“ oder wenn kein Test läuft, gilt immer A und `variante` bleibt leer.
- Ein Besuch zählt in der Auswertung zu der Variante seines ersten Ereignisses.
- Ab 08.12.2026 (Design-Kritik K3) sind die Knöpfe „In den Warenkorb“ auf den Karten der Startseite nur umrandet,
  in beiden Varianten. Der Vergleich A gegen B bleibt gültig; die Warenkorb-Quote vor und nach diesem Tag
  nicht direkt vergleichen.

## Registrierung

**Abgeschaltet seit 08.12.2026** (siehe „Bestellen“). Bestehende Konten können sich weiter anmelden.

Beim Registrieren legt ein Trigger auf `auth.users` automatisch die Zeile in `profiles` an:
- `id` und `email` aus `auth.users`, `rolle = kunde`, `land = DE`.
- `vorname` und `nachname` aus den Registrierungsangaben (`raw_user_meta_data`, Schlüssel `vorname` und
  `nachname`). Fehlt ein Wert oder ist er leer, bleibt das Feld leer (NULL). Längere Angaben werden auf
  200 Zeichen gekürzt.
- Der Trigger darf die Registrierung nie verhindern: keine Pflichtangaben, und gibt es das Profil schon,
  passiert nichts.

## Rechte (Rollen-Matrix)

RLS ist auf allen neun Tabellen eingeschaltet. Zusätzlich werden die Rechte mit `grant` ausdrücklich
vergeben; ohne `grant` hilft auch eine Policy nicht.

| Tabelle | Besucher (`anon`) | Angemeldet (`kunde`) | Admin |
|---|---|---|---|
| `produkt` | aktive lesen | aktive lesen | alle lesen, anlegen, ändern, löschen |
| `bundle_inhalt` | Inhalt aktiver Bundles lesen | Inhalt aktiver Bundles lesen | alle lesen, anlegen, ändern, löschen |
| `profiles` | – | eigenes lesen; nur Name und Adresse ändern | alle lesen |
| `firma` | – | eigene lesen | alle lesen |
| `bestellung` | – (anlegen nur über `bestellung_anlegen`; seit 08.12.2026 abgeschaltet) | eigene lesen; anlegen nur über `bestellung_anlegen` (seit 08.12.2026 abgeschaltet) | alle lesen |
| `bestellposition` | – | Positionen eigener Bestellungen lesen | alle lesen |
| `ereignis` | – (eintragen nur über `ereignis_erfassen`) | – (eintragen nur über `ereignis_erfassen`) | alle lesen und löschen; eigene Ereignisse werden nicht gespeichert |
| `chat_protokoll` | – | – | lesen ohne `frage` und `antwort` (Spaltenrecht); schreiben nur die Funktion `chat` mit dem Server-Zugang |
| `kontaktanfrage` | – | – | alle lesen; nur `status` ändern (Spaltenrecht); anlegen nur die Funktion `chat` mit dem Server-Zugang |
| `faq` | veröffentlichte lesen | veröffentlichte lesen | alle lesen, anlegen, ändern, löschen |
| `aktionsbanner` | veröffentlichte und gültige lesen | veröffentlichte und gültige lesen | alle lesen, anlegen, ändern, löschen |

Nur im SQL Editor (nicht über die Website oder die API):
- `rolle` vergeben (z. B. ersten Admin festlegen), Firmen anlegen und `firma_id` zuordnen.
- Bestellungen ändern oder löschen (z. B. `status`). Angelegt werden sie nur über `bestellung_anlegen` (siehe oben).

Die Prüfung „ist Admin“ übernimmt eine Funktion, die nur `profiles.rolle` der angemeldeten Person liest.
Die Rolle steht nur in `profiles`, nicht in den Registrierungsangaben, weil Nutzer diese selbst ändern können.

Spaltenrechte (seit 11.12.2026): Bei `chat_protokoll` und `kontaktanfrage` gilt das `grant` nur für einzelne Spalten. Eine Abfrage mit `select *` oder auf eine nicht freigegebene Spalte lehnt die Datenbank ab (Fehler 42501); die Verwaltung nennt deshalb jede Spalte einzeln.

## Was beim Kauf festgehalten wird

Preis, Produktname, Laufzeit, MwSt.-Satz, Kontakt (Name, E-Mail), Firmenname und Rechnungsadresse werden in die Bestellung kopiert.
Ändert sich später ein Preis oder zieht der Kunde um, bleibt die alte Bestellung richtig.
Das ist eine bewusste Ausnahme von „jede Information nur einmal“.

## Was beim Löschen passiert

| Gelöscht wird | Folge |
|---|---|
| Produkt | Nicht löschen, sondern `aktiv = false` setzen. Mit Bestellpositionen ist Löschen gesperrt (RESTRICT). |
| Bundle | Seine Zeilen in `bundle_inhalt` werden mitgelöscht (CASCADE), sofern es nie bestellt wurde. |
| Firma | Mit zugeordneten Profilen gesperrt (RESTRICT). |
| Gast-Bestellung | Wird 30 Tage nach `bestellt_am` automatisch gelöscht, mit ihren Positionen. |
| Chat-Protokoll | Frage und Antwort werden 30 Tage nach `erfasst_am` geleert, die ganze Zeile nach 12 Monaten gelöscht (pg_cron). |
| Ereignis | Wird 30 Tage nach `erfasst_am` automatisch gelöscht. Wird ein Produkt gelöscht, bleibt das Ereignis ohne `produkt_id` (SET NULL). |
| Anmeldung (`auth.users`) | Das Profil wird mitgelöscht (CASCADE), außer es hat Bestellungen: dann ist Löschen gesperrt (RESTRICT). Personendaten bei Bedarf anonymisieren, Bestellungen bleiben für die Aufbewahrungspflicht. |
| Bestellung | Ihre Positionen werden mitgelöscht (CASCADE). Im Betrieb eher `status = storniert` setzen. |
| FAQ-Eintrag | Admin löscht direkt; keine andere Tabelle verweist darauf. |
| Aktionsbanner | Admin löscht direkt, auch nach Ablauf von `sichtbar_bis`; keine andere Tabelle verweist darauf. |

## ER-Diagramm (Krähenfuß-Notation)

```mermaid
erDiagram
    FIRMA |o--o{ PROFILES : "beschäftigt"
    PROFILES |o--o{ BESTELLUNG : "gibt auf"
    BESTELLUNG ||--|{ BESTELLPOSITION : "enthält"
    PRODUKT ||--o{ BESTELLPOSITION : "kommt vor in"
    PRODUKT ||--o{ BUNDLE_INHALT : "ist Bundle von"
    PRODUKT ||--o{ BUNDLE_INHALT : "ist enthalten in"
    PRODUKT |o--o{ EREIGNIS : "betrifft"

    FAQ {
        bigint faq_id PK
        text frage
        text antwort
        int reihenfolge
        boolean ist_kondition
        text status
    }
    AKTIONSBANNER {
        bigint banner_id PK
        text text
        text link
        timestamptz sichtbar_von
        timestamptz sichtbar_bis
        text status
    }

    FIRMA {
        int firma_id PK
        text name
        text ust_id UK
        timestamptz angelegt_am
    }
    PROFILES {
        uuid id PK, FK
        int firma_id FK
        text vorname
        text nachname
        text email
        text funktion
        text strasse
        text plz
        text ort
        text land
        text rolle
        timestamptz angelegt_am
    }
    PRODUKT {
        text produkt_id PK
        text art
        text kurzname
        text name
        int preis_cent
        int laufzeit_wochen
        int min_menge
        boolean aktiv
    }
    BUNDLE_INHALT {
        text bundle_id PK, FK
        text paket_id PK, FK
    }
    BESTELLUNG {
        int bestellung_id PK
        uuid profile_id FK
        timestamptz bestellt_am
        text status
        text kontakt_email
        text rechnung_firmenname
        text rechnung_plz
        int zwischensumme_cent
        int mwst_satz
        int mwst_cent
        int gesamt_cent
    }
    BESTELLPOSITION {
        int bestellung_id PK, FK
        int position_nr PK
        text produkt_id FK
        text produktname
        int menge
        int einzelpreis_cent
        int laufzeit_wochen
    }
    EREIGNIS {
        bigint ereignis_id PK
        text name
        text pfad
        text produkt_id FK
        uuid besuch_id
        text variante
        timestamptz erfasst_am
    }
```

`profiles.id` verweist zusätzlich auf `auth.users` (Supabase Auth); diese Tabelle ist im Diagramm nicht gezeichnet.

### Linien in beide Richtungen gelesen

| Linie | Links → rechts | Rechts → links |
|---|---|---|
| FIRMA `\|o--o{` PROFILES | Eine Firma hat null bis viele Profile. | Ein Profil gehört zu keiner oder genau einer Firma (leer bis zur Zuordnung). |
| PROFILES `\|o--o{` BESTELLUNG | Ein Profil gibt null bis viele Bestellungen auf. | Eine Bestellung hat kein Profil (Gast) oder genau eines. |
| BESTELLUNG `\|\|--\|{` BESTELLPOSITION | Eine Bestellung hat eine bis viele Positionen. | Eine Position gehört zu genau einer Bestellung. |
| PRODUKT `\|\|--o{` BESTELLPOSITION | Ein Produkt kommt in null bis vielen Positionen vor. | Eine Position verweist auf genau ein Produkt. |
| PRODUKT `\|\|--o{` BUNDLE_INHALT („ist Bundle von“) | Ein Bundle hat null bis viele Inhaltszeilen (eine je Paket). | Eine Inhaltszeile gehört zu genau einem Bundle. |
| PRODUKT `\|\|--o{` BUNDLE_INHALT („ist enthalten in“) | Ein Paket steckt in null bis vielen Bundles. | Eine Inhaltszeile nennt genau ein Paket. |
| PRODUKT `\|o--o{` EREIGNIS | Ein Produkt hat null bis viele Ereignisse. | Ein Ereignis betrifft kein oder genau ein Produkt. |

### Legende der Linienenden

| Zeichen | Bedeutung |
|---|---|
| `\|\|` | genau eins |
| `\|o` bzw. `o\|` | null oder eins |
| `\|{` | eins bis viele |
| `o{` | null bis viele |

## Prüfung auf Normalisierung (vier Prüffragen)

Merksatz nach William Kent (1983): Jede Spalte beschreibt den Schlüssel, den ganzen Schlüssel und nichts als den Schlüssel.
Lautet eine Antwort Ja, ist das Modell noch nicht normalisiert, außer es ist eine bewusste Ausnahme.

| Prüffrage | Antwort | Begründung |
|---|---|---|
| 1. Steht in einer Zelle mehr als ein Wert, als Liste oder zusammengesetzt? (1. Normalform) | Nein | Name und Adresse sind in Einzelspalten zerlegt, Bundle-Inhalte stehen als einzelne Zeilen in `bundle_inhalt` statt als Liste. Straße und Hausnummer bleiben zusammen, weil der Shop sie nie getrennt braucht. |
| 2. Steht dieselbe Angabe in mehreren Zeilen? | Ja, bewusst | Produktname, Einzelpreis und Laufzeit in `bestellposition` sowie Rechnungsadresse, MwSt.-Satz und Summen in `bestellung` sind Kopien zum Kaufzeitpunkt (Denormalisierung mit Grund: Der Wert muss so bleiben, wie er damals war). `profiles.email` ist eine Kopie aus `auth.users`, damit der Admin sie lesen kann. Die Adresse steht je Profil, bei mehreren Personen einer Firma also mehrfach (siehe `profiles`). Sonst steht jede Angabe einmal, Preise z. B. nur in `produkt`. |
| 3. Hängt eine Spalte nur an einem Teil des Schlüssels? (2. Normalform) | Nein | In `bestellposition` hängen Produkt, Menge und Preis an Bestellung und Positionsnummer zusammen. `bundle_inhalt` hat außer dem Schlüssel keine Spalten. Alle anderen Tabellen haben einen einfachen Schlüssel. |
| 4. Hängt eine Spalte an einer anderen Spalte statt am Schlüssel? (3. Normalform) | Nein, nach Korrektur | Im ersten Entwurf hatte `bestellung` zusätzlich `firma_id`. Die Firma ergibt sich aber schon über das Profil (Umweg Bestellung → Profil → Firma). Korrektur am 01.12.2026: `firma_id` aus `bestellung` gestrichen. Der Firmenname beim Kauf bleibt über `rechnung_firmenname` erhalten. |

Bewusste Ausnahme bei Frage 4: `mwst_cent` und `gesamt_cent` lassen sich aus Zwischensumme und Satz berechnen,
werden aber wie ein Beleg festgehalten.

## Entscheidungen

- 14.12.2026 (Tag 56): Mini-CMS im Admin-Bereich. Neue Tabellen `faq` (löst die feste FAQ in `service/faq.html` ab,
  Status Entwurf/veröffentlicht, Markierung `ist_kondition` für den bestehenden Link `#konditionen`) und
  `aktionsbanner` (Hinweistext mit Gültigkeitszeitraum für die Startseite). Pflege vorerst nur über die Rolle
  `admin`, da es noch keine eigene Rolle „Redaktion“ gibt.
- 07.12.2026 (Tag 51): A/B-Test im Shop. Neue optionale Spalte `ereignis.variante` (`A` oder `B`), Zuteilung erst nach
  der Einwilligung, gespeichert im localStorage `klarwerk-variante` und nach „Ablehnen“ gelöscht.
  `ereignis_erfassen` bekommt den Wert `variante`, `statistik(tage)` liefert zusätzlich `je_variante`.
- 04.12.2026 (Tag 50): Neue Tabelle `ereignis` für die Statistik, nur nach Einwilligung und ohne Personenbezug.
  Gezählt wird je Besuch über eine Zufallskennung im sessionStorage. Eintragen nur über `ereignis_erfassen`
  (prüft, begrenzt, zählt Admins nicht); lesen und löschen nur Admins; Löschen nach 30 Tagen. Beim Bundle-Tausch
  entsteht kein `remove_from_cart`.
- 02.12.2026: `ansprechpartner` wird zu `profiles` (Supabase Auth); die Adresse wandert von `firma` ins Profil;
  das frühere Feld `rolle` (Aufgabe in der Firma) heißt jetzt `funktion`, `rolle` steht für `kunde` oder `admin`.
- 02.12.2026 (Bonus Tag 48): „Demo-Bestellung absenden“ speichert die Bestellung, auch ohne Konto. `profile_id` wird
  optional, Kontakt (Name, E-Mail) wird kopiert. Angelegt wird nur über die Funktion `bestellung_anlegen`, die
  Preise selbst rechnet und Missbrauch begrenzt; Gast-Bestellungen werden nach 30 Tagen gelöscht.
- 02.12.2026: Ein Bundle enthält nur Pakete. Regeln über mehrere Tabellen (Produktart in `bundle_inhalt`,
  Mindestmenge) prüft die Datenbank per Trigger.

## Offene Fragen

- Soll später eine eigene Rolle „Redaktion“ dazukommen (schreibt Entwürfe für `faq`/`aktionsbanner`, veröffentlicht
  aber nicht selbst)? Aktuell pflegt nur `admin`.
- Soll die Verwaltungsseite die Bestellungen anzeigen und den Status ändern können? (später)
- Sollen Ergebnisse des Reifegrad-Tests und Anfragen zum Erstgespräch gespeichert werden? Dann kämen eigene Tabellen dazu (Entscheidung beim Thema Tracking).
- Bonus Tag 50: Welche Ereignisse kommen zusätzlich dazu (z. B. Reifegrad-Test begonnen und abgeschlossen,
  „Erstgespräch“ geklickt)? Erst hier eintragen, dann in Tabelle und Code.
- Kann eine Firma mehrere Standorte oder eine gemeinsame Rechnungsadresse haben (eigene Tabelle `adresse`)?
- Sind die Status-Werte vollständig (eingegangen, bestaetigt, in_arbeit, abgeschlossen, storniert)?
- Ändert jemand seine E-Mail in Supabase Auth, bleibt die Kopie in `profiles` alt. Später per Trigger nachziehen?
- Bleiben die Preise netto in Cent, wenn später auch Verbraucher kaufen dürfen (§ 6 PAngV)?
