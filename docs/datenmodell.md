# Datenmodell – Klarwerk AI (Demo-Shop)

Stand: 02.12.2026. Alles ist erfunden: keine echten Firmen-, Personen- oder Kundendaten.
Datenbank: Supabase (PostgreSQL). Die Anmeldung übernimmt Supabase Auth, Tracking folgt später.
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

## Regeln, die ein Fremdschlüssel allein nicht prüft

Diese Regeln prüft die Datenbank selbst mit Triggern (automatisch ausgeführten Funktionen):
- In `bundle_inhalt` muss `bundle_id` ein Produkt mit `art = bundle` und `paket_id` eines mit `art = paket` sein.
- In `bestellposition` muss `menge` mindestens die `min_menge` des Produkts sein (Head of AI: 3 Monate);
  Pakete und Bundles haben genau die Menge 1.

## Bestellen (auch als Gast)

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

## Registrierung

Beim Registrieren legt ein Trigger auf `auth.users` automatisch die Zeile in `profiles` an:
- `id` und `email` aus `auth.users`, `rolle = kunde`, `land = DE`.
- `vorname` und `nachname` aus den Registrierungsangaben (`raw_user_meta_data`, Schlüssel `vorname` und
  `nachname`). Fehlt ein Wert oder ist er leer, bleibt das Feld leer (NULL). Längere Angaben werden auf
  200 Zeichen gekürzt.
- Der Trigger darf die Registrierung nie verhindern: keine Pflichtangaben, und gibt es das Profil schon,
  passiert nichts.

## Rechte (Rollen-Matrix)

RLS ist auf allen sechs Tabellen eingeschaltet. Zusätzlich werden die Rechte mit `grant` ausdrücklich
vergeben; ohne `grant` hilft auch eine Policy nicht.

| Tabelle | Besucher (`anon`) | Angemeldet (`kunde`) | Admin |
|---|---|---|---|
| `produkt` | aktive lesen | aktive lesen | alle lesen, anlegen, ändern, löschen |
| `bundle_inhalt` | Inhalt aktiver Bundles lesen | Inhalt aktiver Bundles lesen | alle lesen, anlegen, ändern, löschen |
| `profiles` | – | eigenes lesen; nur Name und Adresse ändern | alle lesen |
| `firma` | – | eigene lesen | alle lesen |
| `bestellung` | – (anlegen nur über `bestellung_anlegen`) | eigene lesen; anlegen nur über `bestellung_anlegen` | alle lesen |
| `bestellposition` | – | Positionen eigener Bestellungen lesen | alle lesen |

Nur im SQL Editor (nicht über die Website oder die API):
- `rolle` vergeben (z. B. ersten Admin festlegen), Firmen anlegen und `firma_id` zuordnen.
- Bestellungen ändern oder löschen (z. B. `status`). Angelegt werden sie nur über `bestellung_anlegen` (siehe oben).

Die Prüfung „ist Admin“ übernimmt eine Funktion, die nur `profiles.rolle` der angemeldeten Person liest.
Die Rolle steht nur in `profiles`, nicht in den Registrierungsangaben, weil Nutzer diese selbst ändern können.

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
| Anmeldung (`auth.users`) | Das Profil wird mitgelöscht (CASCADE), außer es hat Bestellungen: dann ist Löschen gesperrt (RESTRICT). Personendaten bei Bedarf anonymisieren, Bestellungen bleiben für die Aufbewahrungspflicht. |
| Bestellung | Ihre Positionen werden mitgelöscht (CASCADE). Im Betrieb eher `status = storniert` setzen. |

## ER-Diagramm (Krähenfuß-Notation)

```mermaid
erDiagram
    FIRMA |o--o{ PROFILES : "beschäftigt"
    PROFILES |o--o{ BESTELLUNG : "gibt auf"
    BESTELLUNG ||--|{ BESTELLPOSITION : "enthält"
    PRODUKT ||--o{ BESTELLPOSITION : "kommt vor in"
    PRODUKT ||--o{ BUNDLE_INHALT : "ist Bundle von"
    PRODUKT ||--o{ BUNDLE_INHALT : "ist enthalten in"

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

- 02.12.2026: `ansprechpartner` wird zu `profiles` (Supabase Auth); die Adresse wandert von `firma` ins Profil;
  das frühere Feld `rolle` (Aufgabe in der Firma) heißt jetzt `funktion`, `rolle` steht für `kunde` oder `admin`.
- 02.12.2026 (Bonus Tag 48): „Demo-Bestellung absenden“ speichert die Bestellung, auch ohne Konto. `profile_id` wird
  optional, Kontakt (Name, E-Mail) wird kopiert. Angelegt wird nur über die Funktion `bestellung_anlegen`, die
  Preise selbst rechnet und Missbrauch begrenzt; Gast-Bestellungen werden nach 30 Tagen gelöscht.
- 02.12.2026: Ein Bundle enthält nur Pakete. Regeln über mehrere Tabellen (Produktart in `bundle_inhalt`,
  Mindestmenge) prüft die Datenbank per Trigger.

## Offene Fragen

- Soll die Verwaltungsseite die Bestellungen anzeigen und den Status ändern können? (später)
- Sollen Ergebnisse des Reifegrad-Tests und Anfragen zum Erstgespräch gespeichert werden? Dann kämen eigene Tabellen dazu (Entscheidung beim Thema Tracking).
- Kann eine Firma mehrere Standorte oder eine gemeinsame Rechnungsadresse haben (eigene Tabelle `adresse`)?
- Sind die Status-Werte vollständig (eingegangen, bestaetigt, in_arbeit, abgeschlossen, storniert)?
- Ändert jemand seine E-Mail in Supabase Auth, bleibt die Kopie in `profiles` alt. Später per Trigger nachziehen?
- Bleiben die Preise netto in Cent, wenn später auch Verbraucher kaufen dürfen (§ 6 PAngV)?
