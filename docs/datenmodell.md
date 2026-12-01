# Datenmodell – Klarwerk AI (Demo-Shop)

Stand: 01.12.2026. Alles ist erfunden: keine echten Firmen-, Personen- oder Kundendaten.
Login und Tracking folgen später und sind hier noch nicht enthalten.

Änderungen am Datenmodell werden immer zuerst hier eingetragen, dann im Code umgesetzt
(z. B. Produktliste in `website/js/app.js`).

## Überblick

| Tabelle | Zweck |
|---|---|
| `firma` | Kunde (B2B): das bestellende Unternehmen |
| `ansprechpartner` | Person bei der Firma, die bestellt |
| `produkt` | Pakete, Bundles und das Monatspaket Head of AI |
| `bundle_inhalt` | Welche Pakete ein Bundle enthält (löst Produkt n : m Produkt auf) |
| `bestellung` | Kopf einer Bestellung mit Beträgen und Rechnungsadresse zum Kaufzeitpunkt |
| `bestellposition` | Einzelne Artikel einer Bestellung (löst Bestellung n : m Produkt auf) |

Begriffe:
- **PK (Primärschlüssel):** Wert, der eine Zeile eindeutig kennzeichnet.
- **FK (Fremdschlüssel):** Verweis auf den Primärschlüssel einer anderen Tabelle.
- **UK (eindeutig):** Wert darf in der Tabelle nur einmal vorkommen.

Grundregeln:
- **Geld:** immer in Cent als `INTEGER`, netto (wie in `app.js`).
- **Zeit:** immer `TIMESTAMPTZ`, also mit Zeitzone.
- **PLZ:** immer `TEXT`, damit führende Nullen erhalten bleiben.
- **Keine Passwörter.** Sie kommen mit dem Login und werden dort nur als Hash gespeichert.

## Tabellen

### firma

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| firma_id | INTEGER | PK, automatisch | 1 |
| name | TEXT | NOT NULL | Muster Metallbau GmbH |
| ust_id | TEXT | optional, UK | DE123456789 |
| strasse | TEXT | NOT NULL | Werkstraße 12 |
| plz | TEXT | NOT NULL | 09111 |
| ort | TEXT | NOT NULL | Chemnitz |
| land | TEXT | NOT NULL, 2 Buchstaben (ISO), Standard „DE“ | DE |
| angelegt_am | TIMESTAMPTZ | NOT NULL, Standard jetzt | 2026-12-01 10:15:00+01 |

### ansprechpartner

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| ansprechpartner_id | INTEGER | PK, automatisch | 7 |
| firma_id | INTEGER | FK → firma, NOT NULL, ON DELETE RESTRICT | 1 |
| vorname | TEXT | NOT NULL | Jana |
| nachname | TEXT | NOT NULL | Kröger |
| email | TEXT | NOT NULL, UK | j.kroeger@muster-metallbau.example |
| rolle | TEXT | optional | Leitung IT |
| angelegt_am | TIMESTAMPTZ | NOT NULL, Standard jetzt | 2026-12-01 10:16:00+01 |

### produkt

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| produkt_id | TEXT | PK, gleiche Kennung wie `data-id` und `app.js` | strategie |
| art | TEXT | NOT NULL, nur `paket`, `bundle`, `monatspaket` | paket |
| kurzname | TEXT | NOT NULL | Strategie |
| name | TEXT | NOT NULL | Conversational AI & Digital Analytics Strategy |
| preis_cent | INTEGER | NOT NULL, >= 0; bei `monatspaket` Preis pro Monat | 520000 |
| laufzeit_wochen | INTEGER | > 0; leer nur bei `monatspaket` | 4 |
| min_menge | INTEGER | NOT NULL, >= 1; Head of AI: 3 (Monate) | 1 |
| aktiv | BOOLEAN | NOT NULL, Standard true | true |

Startdaten (aus `website/js/app.js`):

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

### bestellung

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| bestellung_id | INTEGER | PK, automatisch | 1001 |
| ansprechpartner_id | INTEGER | FK → ansprechpartner, NOT NULL, ON DELETE RESTRICT; die Firma ergibt sich über den Ansprechpartner | 7 |
| bestellt_am | TIMESTAMPTZ | NOT NULL, Standard jetzt | 2026-12-01 14:02:00+01 |
| status | TEXT | NOT NULL, nur `eingegangen`, `bestaetigt`, `in_arbeit`, `abgeschlossen`, `storniert` | eingegangen |
| rechnung_firmenname | TEXT | NOT NULL, Kopie beim Kauf | Muster Metallbau GmbH |
| rechnung_strasse | TEXT | NOT NULL, Kopie beim Kauf | Werkstraße 12 |
| rechnung_plz | TEXT | NOT NULL, Kopie beim Kauf | 09111 |
| rechnung_ort | TEXT | NOT NULL, Kopie beim Kauf | Chemnitz |
| rechnung_land | TEXT | NOT NULL, Kopie beim Kauf | DE |
| zwischensumme_cent | INTEGER | NOT NULL, >= 0, Summe der Positionen netto | 3130000 |
| mwst_satz | INTEGER | NOT NULL, Prozent zum Kaufzeitpunkt | 19 |
| mwst_cent | INTEGER | NOT NULL, kaufmännisch gerundet | 594700 |
| gesamt_cent | INTEGER | NOT NULL, = zwischensumme_cent + mwst_cent | 3724700 |

### bestellposition

| Spalte | Datentyp | Regel | Beispielwert |
|---|---|---|---|
| bestellung_id | INTEGER | PK (zusammen mit position_nr), FK → bestellung, ON DELETE CASCADE | 1001 |
| position_nr | INTEGER | PK (zusammen mit bestellung_id), >= 1 | 2 |
| produkt_id | TEXT | FK → produkt, NOT NULL, ON DELETE RESTRICT; je Bestellung nur einmal | head-of-ai |
| produktname | TEXT | NOT NULL, Kopie beim Kauf | Strategic AI Business Management (Head of AI) |
| menge | INTEGER | NOT NULL; Paket/Bundle: 1; Head of AI: Monate, >= 3 | 3 |
| einzelpreis_cent | INTEGER | NOT NULL, >= 0, Kopie beim Kauf | 690000 |
| laufzeit_wochen | INTEGER | Kopie beim Kauf; leer bei Head of AI | – |

Beispiel Bestellung 1001: Position 1 Startpaket (1 × 1.060.000 Cent), Position 2 Head of AI
(3 × 690.000 Cent) → Zwischensumme 3.130.000 Cent, MwSt. 594.700 Cent, gesamt 3.724.700 Cent.

## Was beim Kauf festgehalten wird

Preis, Produktname, Laufzeit, MwSt.-Satz und Rechnungsadresse werden in die Bestellung kopiert.
Ändert sich später ein Preis oder zieht die Firma um, bleibt die alte Bestellung richtig.
Das ist eine bewusste Ausnahme von „jede Information nur einmal“.

## Was beim Löschen passiert

| Gelöscht wird | Folge |
|---|---|
| Produkt | Nicht löschen, sondern `aktiv = false` setzen. Mit Bestellpositionen ist Löschen gesperrt (RESTRICT). |
| Bundle | Seine Zeilen in `bundle_inhalt` werden mitgelöscht (CASCADE), sofern es nie bestellt wurde. |
| Firma oder Ansprechpartner | Mit Bestellungen gesperrt (RESTRICT). Personendaten bei Bedarf anonymisieren, Bestellungen bleiben für die Aufbewahrungspflicht. |
| Bestellung | Ihre Positionen werden mitgelöscht (CASCADE). Im Betrieb eher `status = storniert` setzen. |

## ER-Diagramm (Krähenfuß-Notation)

```mermaid
erDiagram
    FIRMA ||--o{ ANSPRECHPARTNER : "beschäftigt"
    ANSPRECHPARTNER ||--o{ BESTELLUNG : "gibt auf"
    BESTELLUNG ||--|{ BESTELLPOSITION : "enthält"
    PRODUKT ||--o{ BESTELLPOSITION : "kommt vor in"
    PRODUKT ||--o{ BUNDLE_INHALT : "ist Bundle von"
    PRODUKT ||--o{ BUNDLE_INHALT : "ist enthalten in"

    FIRMA {
        int firma_id PK
        text name
        text ust_id UK
        text strasse
        text plz
        text ort
        text land
        timestamptz angelegt_am
    }
    ANSPRECHPARTNER {
        int ansprechpartner_id PK
        int firma_id FK
        text vorname
        text nachname
        text email UK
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
        int ansprechpartner_id FK
        timestamptz bestellt_am
        text status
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

### Linien in beide Richtungen gelesen

| Linie | Links → rechts | Rechts → links |
|---|---|---|
| FIRMA `\|\|--o{` ANSPRECHPARTNER | Eine Firma hat null bis viele Ansprechpartner. | Ein Ansprechpartner gehört zu genau einer Firma. |
| ANSPRECHPARTNER `\|\|--o{` BESTELLUNG | Ein Ansprechpartner gibt null bis viele Bestellungen auf. | Eine Bestellung hat genau einen Ansprechpartner. |
| BESTELLUNG `\|\|--\|{` BESTELLPOSITION | Eine Bestellung hat eine bis viele Positionen. | Eine Position gehört zu genau einer Bestellung. |
| PRODUKT `\|\|--o{` BESTELLPOSITION | Ein Produkt kommt in null bis vielen Positionen vor. | Eine Position verweist auf genau ein Produkt. |
| PRODUKT `\|\|--o{` BUNDLE_INHALT („ist Bundle von“) | Ein Bundle hat null bis viele Inhaltszeilen (eine je Paket). | Eine Inhaltszeile gehört zu genau einem Bundle. |
| PRODUKT `\|\|--o{` BUNDLE_INHALT („ist enthalten in“) | Ein Paket steckt in null bis vielen Bundles. | Eine Inhaltszeile nennt genau ein Paket. |

### Legende der Linienenden

| Zeichen | Bedeutung |
|---|---|
| `\|\|` | genau eins |
| `o\|` | null oder eins |
| `\|{` | eins bis viele |
| `o{` | null bis viele |

## Prüfung auf Normalisierung (vier Prüffragen)

Merksatz nach William Kent (1983): Jede Spalte beschreibt den Schlüssel, den ganzen Schlüssel und nichts als den Schlüssel.
Lautet eine Antwort Ja, ist das Modell noch nicht normalisiert, außer es ist eine bewusste Ausnahme.

| Prüffrage | Antwort | Begründung |
|---|---|---|
| 1. Steht in einer Zelle mehr als ein Wert, als Liste oder zusammengesetzt? (1. Normalform) | Nein | Name und Adresse sind in Einzelspalten zerlegt, Bundle-Inhalte stehen als einzelne Zeilen in `bundle_inhalt` statt als Liste. Straße und Hausnummer bleiben zusammen, weil der Shop sie nie getrennt braucht. |
| 2. Steht dieselbe Angabe in mehreren Zeilen? | Ja, bewusst | Produktname, Einzelpreis und Laufzeit in `bestellposition` sowie Rechnungsadresse, MwSt.-Satz und Summen in `bestellung` sind Kopien zum Kaufzeitpunkt (Denormalisierung mit Grund: Der Wert muss so bleiben, wie er damals war). Sonst steht jede Angabe einmal: Firmenadresse nur in `firma`, Preise nur in `produkt`. |
| 3. Hängt eine Spalte nur an einem Teil des Schlüssels? (2. Normalform) | Nein | In `bestellposition` hängen Produkt, Menge und Preis an Bestellung und Positionsnummer zusammen. `bundle_inhalt` hat außer dem Schlüssel keine Spalten. Alle anderen Tabellen haben einen einfachen Schlüssel. |
| 4. Hängt eine Spalte an einer anderen Spalte statt am Schlüssel? (3. Normalform) | Nein, nach Korrektur | Im ersten Entwurf hatte `bestellung` zusätzlich `firma_id`. Die Firma ergibt sich aber schon über `ansprechpartner_id`, weil jeder Ansprechpartner zu genau einer Firma gehört (Umweg Bestellung → Ansprechpartner → Firma). Korrektur am 01.12.2026: `firma_id` aus `bestellung` gestrichen. Der Firmenname beim Kauf bleibt über `rechnung_firmenname` erhalten. |

Bewusste Ausnahme bei Frage 4: `mwst_cent` und `gesamt_cent` lassen sich aus Zwischensumme und Satz berechnen,
werden aber wie ein Beleg festgehalten.

## Offene Fragen

- Wird „Demo-Bestellung absenden“ später wirklich gespeichert, oder bleibt der Warenkorb nur im Browser?
- Sollen Ergebnisse des Reifegrad-Tests und Anfragen zum Erstgespräch gespeichert werden? Dann kämen eigene Tabellen dazu (Entscheidung beim Thema Tracking).
- Kann eine Firma mehrere Standorte oder Rechnungsadressen haben (eigene Tabelle `adresse`)?
- Sind die Status-Werte vollständig (eingegangen, bestaetigt, in_arbeit, abgeschlossen, storniert)?
- Darf ein Bundle andere Bundles enthalten? Vorschlag: nein, `bundle_inhalt` nennt nur Pakete.
- Regeln, die ein einfacher Fremdschlüssel nicht prüft (Art des Produkts in `bundle_inhalt`, Head of AI mindestens 3 Monate): in der Datenbank per Prüfregel oder in der Anwendung umsetzen?
- Bleiben die Preise netto in Cent, wenn später auch Verbraucher kaufen dürfen (§ 6 PAngV)?
