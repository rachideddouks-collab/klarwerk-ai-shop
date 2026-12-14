# Datenorte – welche Daten fallen bei Klarwerk AI an?

Stand: 11.12.2026. Eigene Arbeitsliste (keine Rechtstext), geordnet nach vier Orten. Quelle der Einzelheiten:
`docs/datenmodell.md`, `supabase/schema.sql`, `supabase/functions/chat/index.ts`, `website/js/app.js`,
`website/datenschutz.html`. Bei Widerspruch gilt `docs/datenmodell.md`.

## 1. Im Browser (bleibt auf dem Gerät)

| Speicherort | Schlüssel | Inhalt | Zweck | Dauer |
|---|---|---|---|---|
| localStorage | `klarwerk-warenkorb` | Produkt-Kennung + Menge | Warenkorb | bis geleert |
| localStorage | `klarwerk-einwilligung` | `ja` / `nein` | Wahl im Statistik-Banner | bis Widerruf |
| localStorage | `klarwerk-variante` | `A` / `B` | A/B-Test-Zuteilung | bis Widerruf/Ablehnen |
| sessionStorage | `klarwerk-besuch` | Zufalls-UUID (`besuch_id`) | Statistik je Besuch, kein Personenbezug | bis Tab geschlossen |
| localStorage | `kiReife` | Antworten KI-Reifegrad-Test (Zahlen-Array) | Test fortsetzen können | bis zurückgesetzt |
| localStorage | `sb-…-auth-token` (supabase-js) | Anmelde-/Zugriffstoken | angemeldet bleiben | bis Abmelden/Ablauf |
| Seitenspeicher (RAM) | – | Chat-Verlauf dieser Sitzung | laufendes Gespräch zeigen | bis Neuladen der Seite |

Keine Cookies. Schriften, CSS, JS, Bilder liegen alle lokal, kein Fremdserver außer Supabase (Abschnitt 4).

## 2. In der Datenbank (Supabase, EU Frankfurt)

| Tabelle | Personenbezogene Daten? | Wesentlicher Inhalt |
|---|---|---|
| `firma` | nein | Firmenname, USt-ID |
| `profiles` | ja | Vor-/Nachname, E-Mail (Kopie aus `auth.users`), Funktion, Adresse, Rolle |
| `auth.users` (Supabase Auth, nicht eigenes Modell) | ja | E-Mail, Passwort-Hash |
| `produkt`, `bundle_inhalt` | nein | Produktkatalog, Preise, Laufzeiten |
| `bestellung`, `bestellposition` | ja | Kontakt (Name, E-Mail), Rechnungsadresse, Firma, Beträge, bestellte Pakete — **Bestellen ist abgeschaltet, nur in der lokalen Vorschau aktiv** |
| `ereignis` | nein | Statistik: Ereignisname, Pfad, Produkt, zufällige Besuchskennung, Testvariante — bewusst ohne Name, E-Mail, IP, Konto |
| `chat_protokoll` | eingeschränkt | Gesprächskennung, Seite, Gerät, Modell, Tokens/Kosten, Status; Frage/Antwort mit maskierter E-Mail/Telefon/IBAN, nach 30 Tagen geleert |
| `kontaktanfrage` | ja | Name, E-Mail, Anliegen aus dem Chat-Kontaktformular — **nur in der lokalen Vorschau**, Löschung nach 30 Tagen |

## 3. Im Chat (je Anfrage verarbeitet)

| Was geht hinein | Woher | Besonderheit |
|---|---|---|
| Frage + bis zu 10 letzte Verlauf-Nachrichten | Eingabe im Chatfenster | E-Mail, Telefon, IBAN werden vor dem Versand durch Platzhalter ersetzt |
| Seite, Gerät (handy/desktop), Gesprächs- und Fragennummer | Browser/Website | geht ins Protokoll (`chat_protokoll`), nicht an Claude |
| Produktdaten (Preise, Laufzeiten) | Datenbank, live bei jeder Frage | nur Daten, als solche gekennzeichnet (Schutz vor Prompt-Injection) |
| Antwort: Text + Aktion (`keine`/`kontaktformular`) | Claude | feste Struktur, kein Markdown |
| Name, E-Mail, Anliegen (Kontaktformular) | Kunde, nur bei Weiterleitung | geht **nicht** an Claude, nur in `kontaktanfrage` |
| Anliegen einer Kontaktanfrage, maskiert, ohne Name/E-Mail | Admin-Werkzeug „Antwortvorschlag“ | nichts wird gespeichert oder versendet |

## 4. Bei Diensten (externe Verarbeitung)

| Dienst | Was er bekommt | Zweck | Sitz |
|---|---|---|---|
| GitHub Pages | IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser/OS (technisch beim Seitenaufruf) | Website ausliefern | USA (Data Privacy Framework) |
| Supabase | alle Daten aus Abschnitt 2, plus IP-Adresse je Abfrage | Datenbank, Auth, Edge Function `chat` | EU (Frankfurt) |
| Anthropic (Claude-API) | maskierter Chat-Verlauf bzw. maskiertes Anliegen; **nie** Name, E-Mail, IP oder Konto | Antworten/Entwürfe erzeugen | USA |

## Kurzfassung

- **Eindeutig personenbezogen:** `profiles`, `auth.users`, `bestellung`/`bestellposition` (derzeit abgeschaltet), `kontaktanfrage`.
- **Bewusst ohne Personenbezug:** `ereignis` (Statistik), Warenkorb und Testantworten im Browser.
- **Nur maskiert nach außen:** alles, was an Claude (Anthropic) geht.
- **Einzige Fremdserver:** GitHub Pages (Hosting) und Supabase (Datenbank/Functions); kein CDN, keine Werbung, kein Social-Media-Einbau.
