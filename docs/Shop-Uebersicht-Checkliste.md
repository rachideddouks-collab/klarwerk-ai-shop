# Shop-Übersicht: Checkliste Tag 41–55 – Ergebnisse

Stand der Prüfung: 14.12.2026. Grundlage: `Tag56_Shop-Uebersicht_Checkliste.pdf` (Stand Ende Tag 55, 11.12.2026).
Geprüft am Code-Stand `e5478be`. Legende: ✅ erfüllt · ⚠️ bewusst anders/eingeschränkt (mit Begründung) · ❔ nicht aus
dem Code prüfbar.

## 1 · Grundlagen und Design

| Punkt | Ergebnis |
|---|---|
| Erfunden, keine echten Daten | ✅ Klarwerk AI, Team und Kunden sind erfunden (CLAUDE.md) |
| Mindestens drei Produkte | ✅ fünf Pakete (Strategie, Governance, Automatisierung, Agenten & BI, Head of AI) |
| Als Demo gekennzeichnet | ✅ Demo-Hinweis oben auf allen 18 Seiten |
| Kontrast mindestens 4,5 : 1 | ✅ geprüft (siehe `docs/Abnahme-Checkliste.md`): niedrigster Wert 5,2 : 1 |
| Header, Navigation, Footer auf allen Seiten | ✅ alle 18 Seiten haben `<header class="kopf">`, `<nav>` und `<footer>` |
| Handyansicht: kein seitliches Scrollen, Menü öffnet/schließt | ✅ geprüft bei 320 px (siehe `docs/Abnahme-Checkliste.md`); `menue-btn` setzt `aria-expanded` |

## 2 · Produktseiten und Bilder

| Punkt | Ergebnis |
|---|---|
| Eigene Produktseite je Paket, Karte führt hin, Zurück klappt | ✅ fünf Seiten in `produkte/`, jede mit „Zurück zu allen Paketen“ |
| Name, Preis, Texte aus der Datenbank | ✅ seit Tag 54: `js/app.js` Abschnitt 4 lädt Preis/Laufzeit/Name aus `produkt` |
| „inkl. MwSt.“ und Versandhinweis bzw. Grundpreis | ⚠️ bewusst anders: Klarwerk ist ein **B2B**-Shop (CLAUDE.md), Preise stehen **netto zzgl. MwSt.**, nicht brutto inkl. MwSt. – für B2B-Angebote üblich und korrekt. Versand/Grundpreis entfallen, weil es Beratungspakete sind, keine versendete Ware |
| Passende Bilder statt Platzhaltern | ✅ Pexels-Fotos auf Startseite und Produktseiten |
| Alternativtext, Breite, Höhe bei Bildern | ✅ kein `<img>` ohne `alt`, `width` oder `height` |
| KI-Bilder gekennzeichnet | ❔ entfällt: alle Bilder sind echte Fotos (Pexels), keine KI-Bilder im Einsatz |

## 3 · Warenkorb und Demo-Bestellung

| Punkt | Ergebnis |
|---|---|
| Zähler im Header | ✅ `#anzahl` im Kopf, aktualisiert von `js/app.js` |
| Lokaler Speicher, bleibt erhalten | ✅ `localStorage` „klarwerk-warenkorb“, nur Kennung und Menge |
| Preise in Cent, deutsch angezeigt | ✅ `preis_cent`, `Intl.NumberFormat` auf Euro (`formatiere`) |
| Warenkorb-Seite: Menge, Entfernen, Summe | ✅ vorhanden; Summe zeigt „zzgl. MwSt.“ statt „inkl. MwSt.“ (siehe B2B-Hinweis oben) |
| „Demo-Bestellung absenden“ bestätigt und leert | ⚠️ funktioniert technisch (`bestellung_anlegen`), ist aber **seit 08.12.2026 öffentlich abgeschaltet** (CLAUDE.md), weil Impressum/Datenschutz die verantwortliche Person noch als Platzhalter zeigen; nur in der lokalen Vorschau (127.0.0.1/localhost) aktiv |

## 4 · Datenbank, Konto und Rollen

| Punkt | Ergebnis |
|---|---|
| Supabase-Region Europa/Frankfurt | ✅ laut Datenschutzerklärung: „Rechenzentrum in der EU (Frankfurt am Main)“ |
| Registrieren, Anmelden, Mein Konto, Abmelden | ⚠️ Anmelden/Mein Konto/Abmelden funktionieren; **Registrieren ist seit 08.12.2026 öffentlich abgeschaltet** (gleicher Grund wie oben), nur bestehende Konten können sich anmelden |
| Zwei Testkonten (Kunde, admin) | ✅ geprüft (14.12.2026, lokale Vorschau): `test@klarwerk.example` (Admin) sieht „Zur Verwaltung“ und hat Zugriff auf `admin.html`; `kunde-test@klarwerk.example` (Kunde) sieht den Link nicht, `admin.html` zeigt „Kein Zugriff“ |
| Nur Project URL und Publishable Key im Code | ✅ `js/supabase-config.js` enthält nur `sb_publishable_…` und die URL, kein Secret Key |

## 5 · Statistik und Einwilligung

| Punkt | Ergebnis |
|---|---|
| Banner „Ablehnen“/„Annehmen“, gleich groß, nichts vor Annehmen | ✅ beide als `.btn-zweit`, gleiche Größe; Versand erst nach `wahl === "ja"` |
| „Datenschutz-Einstellungen“ im Footer | ✅ auf allen Seiten, öffnet das Banner erneut |
| Mindestens page_view, view_item, add_to_cart, remove_from_cart, view_cart, purchase | ✅ alle sechs Ereignisnamen in `ereignis_erfassen` erlaubt |
| Keine Namen/E-Mail/IP/Konto-ID/Eingaben, nur Pfad | ✅ `ereignis`-Tabelle hat nur Ereignisname, Pfad, Produkt, Besuchskennung |
| Eigene Tabelle: jeder trägt ein, nur Admin liest/löscht, 30 Tage | ✅ `grant execute` an `anon, authenticated` für die Funktion, `select`/`delete` nur Admin-Policy, `pg_cron`-Löschung nach 30 Tagen |

## 6 · Chatbot

| Punkt | Ergebnis |
|---|---|
| KI-Hinweis, keine persönlichen Daten, Speicherdauer vor der ersten Frage | ✅ Hinweis mit Link zu `datenschutz.html#chat` |
| Antwortet nur mit Shop-Angaben, Produkte live aus der Datenbank, nur lesend | ✅ seit Tag 54 (Anweisung v3/v4): liest `produkt`/`bundle_inhalt` mit dem Publishable Key |
| Bleibt beim Thema, kurz, ohne Markdown, in der Sprache der Frage | ✅ `docs/chatbot-regeln.md`: „kein Markdown“, „in der Sprache der Frage“ |
| Leitet an Kontakt weiter, Kontaktformular bei „Ich will einen Menschen“ | ✅ Anweisung v4, Tabelle `kontaktanfrage` |
| Kostenbremse: 500 Zeichen, letzte 10 Nachrichten, Haiku/Sonnet | ✅ `MAX_NACHRICHTEN = 10`, 500-Zeichen-Grenze, Modell `claude-haiku-5-5` |
| Funktion `chat` antwortet nur der eigenen Website | ✅ erlaubte Herkünfte: die eigene GitHub-Pages-Adresse und die lokale Vorschau |
| Protokoll je Antwort, E-Mail/Telefon ersetzt, 30 Tage gelöscht | ✅ `chat_protokoll` mit Tokens, Kosten, Status, Antwortzeit; `maskieren()` ersetzt E-Mail/Telefon/IBAN |
| API-Schlüssel nur als Secret in Supabase | ✅ `ANTHROPIC_API_KEY` nur über `Deno.env.get`, in keiner Projektdatei |
| Antwortet im Live-Shop | ✅ laut `docs/Abnahme-Checkliste.md` am 09.12.2026 live geprüft |

## 7 · Admin-Bereich

| Punkt | Ergebnis |
|---|---|
| Nur Rolle admin | ✅ `admin.html` zeigt „Kein Zugriff“ ohne Admin-Rolle (lokal geprüft) |
| Tab „Statistik“: Warenkorb-Quote, Bestellquote, Abbruch, Admin nicht mitgezählt | ✅ alle drei Kennzahlen in `js/admin.js`; `ist_admin()`-Ausnahme in `ereignis_erfassen` |
| Bereich Chatbot: Kosten/Tokens/Fehler, Kontaktanfragen | ✅ Tab „Chat“ (Kennzahlen aus `chat_protokoll`) und Tab „Anfragen“ (Tag 54) |

## 8 · Rechtstexte

| Punkt | Ergebnis |
|---|---|
| Datenschutzerklärung nach Art. 13 DSGVO vollständig | ✅ 14 Abschnitte, Verantwortlicher/Rechte/Widerspruch/Beschwerde/Stand-Datum (14.12.2026) |
| Hosting, Datenbank, Chatbot, Kontaktformular passend zum Code | ✅ eigene Abschnitte für GitHub Pages, Supabase, Chat `#chat`, Anfragen |
| Impressum nach § 5 DDG, Platzhalter, Demo-Hinweis, kein OS-Link | ✅ Rechtsform/Name/Adresse in `[eckigen Klammern]`, kein OS-Link |
| Impressum/Datenschutz im Footer jeder Seite verlinkt, auch Bildnachweis | ✅ alle 18 Seiten verlinken beide Seiten sowie `bildnachweis.html` |

## Offene Punkte

1. **Registrieren und Demo-Bestellung öffentlich abgeschaltet** seit 08.12.2026, bis Name/Anschrift der
   verantwortlichen Person in Impressum und Datenschutzerklärung eingetragen sind (bekannte, dokumentierte
   Einschränkung, keine neue Lücke).
2. **„inkl. MwSt.“/Versandhinweis** gilt für den in der Vorlage angenommenen B2C-Shop mit Versand; Klarwerk ist
   bewusst ein B2B-Beratungsshop mit Nettopreisen – diese Checklistenpunkte passen nicht auf dieses Geschäftsmodell.
