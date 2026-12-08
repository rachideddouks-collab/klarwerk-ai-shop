# Design-, UX- und Bild-Audit Klarwerk AI (Demo-Shop)

Stand: 08.12.2026, nach Umsetzung der Design-Kritik K1 bis K9 (`main` = `ce5d6aa`).
Geprüft: alle 18 Seiten in der lokalen Vorschau bei 1920, 768 und 375 px (zusätzlich 320 px), alle Bilddateien in `website/images/`, `docs/Bildliste.md`, `bildnachweis.html`.
Methode: automatische Messung je Seite und Breite (seitliches Scrollen, Tippflächen unter 24 × 24 px, Schriftgrößen, Kontrast jedes Textelements gegen seinen Hintergrund, verzerrte Bilder), Bildschirmfotos, Sichtprüfung jedes Fotos, Metadaten-Prüfung der WebP-Dateien.
Hinweis: In der Arbeitskopie liegen zurzeit nicht committete Änderungen einer anderen Sitzung (Bestellen und Registrieren gesperrt, `noindex`). Sie sind nicht Teil dieses Audits.

## Gesamteinschätzung: 8 / 10

- **Stark:** einheitliches Designsystem (eine Schrift, sechs Größen, feste Palette), klare Kundenreise mit einem empfohlenen Einstieg, sauberer Kontrast überall (gemessen: kein Text unter WCAG AA), kein seitliches Scrollen auf 54 geprüften Seiten-Breiten-Kombinationen, alle Bilder lokal, WebP, ohne EXIF, unter 160 KB, mit Bildnachweis.
- **Abzug:** Bildsprache uneinheitlich, ein Foto verstößt gegen die eigene Bildregel (Firmenkonto), zwei Motive passen inhaltlich nur lose zum Paket, Tablet-Ansicht (768 px) sehr lang, Bilder ohne `srcset` (Handy lädt 1200 px für 104 px Vorschau).

## Kritische Probleme (sofort)

| # | Problem | Warum kritisch | Lösung |
|---|---|---|---|
| C1 | **Strategie-Foto `planungstafel-haftzettel.webp`**: Urheber ist „Walls.io“, ein Firmenkonto. | Verstößt gegen die eigene Regel „Fotograf muss genannt sein (kein Sammelkonto)“ – aus genau diesem Grund wurde ein Pixabay-Foto verworfen. Zusätzlich lesbare englische Wörter („FUN FACT“, „HOW-TO“, „PRODUCT“): Das Motiv ist eine Social-Media-Redaktionstafel, keine KI-Strategie. Rechtlich geringes Risiko (Pexels-Lizenz gilt), aber Regelverstoß und Themenbruch. | Ersetzen (Alternativen in der Bildtabelle), Bildliste, `bildnachweis.html` und `BILDNACHWEIS.txt` nachziehen. |
| C2 | **Impressum und Datenschutzerklärung sind Platzhalter.** | Für den Demo-Shop gewollt (`CLAUDE.md`). Vor jedem echten Betrieb Pflicht (§ 5 DDG, Art. 13 DSGVO), sonst Abmahnrisiko. | Für die Demo so lassen; vor echtem Einsatz vollständig ausfüllen bzw. von Fachleuten erstellen lassen. Keine Rechtsberatung. |

Weitere rechtliche Prüfung ohne Befund: keine erkennbaren Personen (beim Tablet-Foto nur Hände), keine lesbaren Marken oder Logos, keine eingebetteten Medien (YouTube, Maps), keine Schriften oder Skripte von fremden Servern, Statistik erst nach Einwilligung.

## Wichtige Verbesserungen (zeitnah)

| # | Befund (gemessen) | Empfehlung |
|---|---|---|
| W1 | **Tablet 768 px:** Titelbild 705 × 529 px füllt den ersten Bildschirm; der nächste Abschnitt beginnt erst bei etwa 950 px. Produktkarten einspaltig, je 705 × 779 px; Startseite 9.065 px lang (Handy: 6.737 px). | Bis 860 px Titelbild flacher: `.start img { aspect-ratio: 2 / 1; max-height: 320px; }`. Produktkarten von 561 bis 860 px wie am Handy waagerecht (Bild links 200 px, Text rechts) oder zwei Spalten. |
| W2 | **Keine responsiven Bilder:** Auch am Handy (Vorschau 104 px breit) werden die 1200-px-Dateien geladen, zusammen rund 330 KB. | Je Foto eine 600-px-Fassung (`…-600.webp`) und `srcset="… 600w, … 1200w"` mit `sizes` (Karten: `(max-width: 560px) 104px, (max-width: 1000px) 50vw, 360px`). Spart am Handy etwa 60 %. |
| W3 | **Bildsprache uneinheitlich:** blau-neon (Titelbild, Tablet), neutral grau (Roboterarm), hell-weiß bzw. warm (Besprechungsraum, Planungstafel). | Bildregel ergänzen: „kühle Blau- und Grautöne, ruhiger Hintergrund, keine Weitwinkelverzerrung“. Neue Motive danach auswählen (C1, W4, N1, N2). Keine Farbfilter per CSS (verfälscht und schwer wartbar). |
| W4 | **Automatisierung zeigt einen Industrieroboter**, das Paket automatisiert aber Geschäftsprozesse mit LowCode (Software). | Motiv mit Prozess- oder Ablaufbezug wählen (siehe Bildtabelle) oder bewusst bleiben, weil die Zielgruppe Industrie ist – dann Alternativtext auf den Paketbezug ausrichten. |
| W5 | **18 px auf `potenzial-check.html`** (drei `h3` im Beispielergebnis: „Sofort starten“ usw.). | Auf 20 px setzen; Regel „nur sechs Schriftgrößen“. |
| W6 | **Produktseiten:** Das Paketbild ist das größte Element im ersten Bildschirm (LCP), hat aber keine Ladepriorität. | `fetchpriority="high"` am Bild der fünf Produktseiten. |
| W7 | **`serverschraenke-gang.webp` 157 KB** (andere 19 bis 51 KB). | Mit Qualität 72 bis 75 neu speichern (Ziel unter 100 KB); Bildliste anpassen. |

## Nice-to-haves

| # | Befund | Empfehlung |
|---|---|---|
| N1 | Governance-Foto (Rechenzentrum) zeigt Infrastruktur, nicht Regeln und Verantwortung. | Motiv mit Ordnung, Prüfung, Freigabe (siehe Bildtabelle). |
| N2 | Head-of-AI-Foto: leerer Raum, starke Weitwinkelverzerrung, Froschperspektive; wirkt kühl und leer statt „Führung, Steuerung“. | Ruhigeres Motiv auf Augenhöhe (siehe Bildtabelle). |
| N3 | Tabellenlinks auf `leistungen/index.html` sind 22 px hoch. | Erfüllt WCAG 2.5.8 über den Abstand; trotzdem `padding-block: 2px` für bequemeres Tippen. |
| N4 | Ungenutzte Dateien werden mitveröffentlicht: `start.svg`, `produkt-1..5.svg`. | In `archiv/` verschieben (nicht unter `website/`). |
| N5 | Nur WebP. | Optional AVIF über `<picture>` mit WebP-Rückfall; Gewinn hier gering, daher niedrige Priorität. |
| N6 | Vertrauen: Es gibt keine Referenzen (bewusst, alles erfunden). | Den erfundenen Musterbericht prominenter verlinken (z. B. auf jeder Produktseite „Beispielergebnis ansehen“); keine erfundenen Kundenstimmen, die echt wirken. |
| N7 | Alternativtexte sind beschreibend und deutsch, aber ohne Bezug zum Paket. | Optional Kontext ergänzen, z. B. „Planungstafel mit Haftzetteln, Symbolbild für die KI-Strategie“. Keine Schlüsselwörter stapeln. |

## Bild-für-Bild-Analyse

Alle Fotos: Pexels-Lizenz (https://www.pexels.com/license/), 1200 px breit, WebP, keine EXIF/XMP-Daten (nur Farbprofil), nicht verzerrt (`object-fit: cover`), Bildnachweis vorhanden.
Jede Alternative vor dem Einbau mit der eigenen Prüfliste prüfen: keine erkennbaren Personen, keine lesbaren Marken oder Logos, Fotograf namentlich genannt (kein Firmen- oder Sammelkonto), Eintrag in `docs/Bildliste.md` und `bildnachweis.html`.

| Bild-Position | Themenrelevanz | Qualität | Rechtliches Risiko | Vorschlag / Alternative (Quelle, Suchbegriff, Lizenz) |
|---|---|---|---|---|
| Startseite, Titelbild `roboterhand-netz.webp` (4 : 3, 36 KB) | Gut: steht sinnbildlich für KI, Blau passt zur Palette. Schwäche: verbreitetes Symbolmotiv (Roboterhand), kein Industriebezug. | Scharf, gute Komprimierung, Ausschnitt mittig passt; am Handy 2 : 1 ohne Verlust. | Gering: keine Personen und keine Logos, Urheberin Tara Winstead genannt. | Behalten. Optional mit mehr Industriebezug: (1) Pexels, „automated factory blue light“, Pexels-Lizenz; (2) Pexels, „circuit board macro blue“, Pexels-Lizenz; (3) Unsplash, „industrial automation abstract“, Unsplash License. |
| Strategie `planungstafel-haftzettel.webp` (16 : 9, 22 KB) | **Schwach**: Social-Media-Redaktionstafel („FUN FACT“, „HOW-TO“), englische Wörter. | Scharf, gute Größe; Spiegelung einer Person, unscharf. | **Regelverstoß**: Firmenkonto Walls.io statt Fotograf (siehe C1). | Ersetzen: (1) Pexels, „roadmap whiteboard planning“, Pexels-Lizenz; (2) Pexels, „strategy flowchart paper“, Pexels-Lizenz; (3) Unsplash, „workshop sticky notes blank“, Unsplash License (Zettel ohne lesbare Schrift). |
| Governance `serverschraenke-gang.webp` (16 : 9, 157 KB) | Mittel: steht für Daten, nicht für Regeln, Rollen und Compliance. | Scharf, aber größte Datei (W7). | Gering: keine Personen, keine lesbaren Logos. | Neu speichern (W7). Optional: (1) Pexels, „document folders shelf“, Pexels-Lizenz; (2) Pexels, „checklist clipboard pen“, Pexels-Lizenz; (3) Unsplash, „padlock data security abstract“, Unsplash License. |
| Automatisierung `roboterarm-greifer.webp` (16 : 9, 19 KB) | Mittel: Robotik statt LowCode-Prozessautomatisierung (W4). | Scharf, ruhiger Hintergrund, kleine Datei. | Gering: keine Personen, kein Logo. | (1) Pexels, „conveyor belt automation“, Pexels-Lizenz; (2) Pexels, „flowchart diagram screen“, Pexels-Lizenz; (3) Unsplash, „workflow automation abstract“, Unsplash License. |
| Agenten & BI `tablet-balkendiagramm.webp` (16 : 9, 42 KB) | Gut: Dashboard und Kennzahlen, Blau passt zum Titelbild. | Scharf; Hintergrund unruhig (Tastatur, Monitore). | Gering: nur Hände sichtbar, Schrift unscharf. | Behalten. |
| Head of AI `besprechungsraum-leer.webp` (16 : 9, 51 KB) | Mittel: Besprechung passt, leerer Raum wirkt aber unbelebt (N2). | Scharf; starke Weitwinkelverzerrung, warme Farben weichen vom Stil ab. | Gering: keine Personen, keine Marken. | (1) Pexels, „conference table notebook laptop“, Pexels-Lizenz; (2) Pexels, „office desk city view“, Pexels-Lizenz; (3) Unsplash, „boardroom minimal“, Unsplash License. |
| Bildnachweis, sechs Vorschaubilder | Gut: Nachweis zum Bild. | Wie oben, `loading="lazy"`. | Kein Risiko. | `alt=""` ist richtig, weil die Beschriftung daneben das Bild nennt. |
| Über uns, `team-1..4.svg` | Gut: erfundene Personen, gezeichnet. | Vektor, unter 1 KB. | Kein Risiko (selbst erstellt). | Behalten. |
| Logo, Favicon | Gut. | Vektor. | Kein Risiko (selbst erstellt, erfundene Marke). | Behalten. |

## Farben und Barrierefreiheit (gemessen)

| Paar | Kontrast | Bewertung |
|---|---|---|
| Text #1A1A1A auf Hellgrau #F4F6F8 | 16,07 : 1 | AA und AAA |
| Text leise #4A5568 auf #F4F6F8 / #FFFFFF | 6,95 / 7,53 : 1 | AA |
| Petrolgrün #0B6B73 auf Weiß / Hellgrau / Hellblau #E4ECF7 | 6,24 / 5,76 / 5,24 : 1 | AA |
| Weiß auf Petrolgrün (Knöpfe, Etikett „Sie sparen“) | 6,24 : 1 | AA |
| Hell auf dunkel #E1E8F4 auf Nachtblau #12284C | 11,89 : 1 | AAA |
| Teal #6FC2C9 auf Nachtblau | 7,14 : 1 | AAA |
| Demo-Leiste #FFD966 auf #1A1A1A | 12,74 : 1 | AAA |
| Feldrahmen #4A5568 auf Weiß | 7,53 : 1 | Bedienelement, 3 : 1 erfüllt |
| Kartenrand #D5DBE3 auf Weiß | 1,39 : 1 | nur Schmuck, keine Pflicht |

- Die automatische Messung jedes Textelements auf allen 18 Seiten bei 1920, 768 und 375 px fand keine Unterschreitung. Text liegt nirgends auf Fotos.
- Fokus sichtbar (Rahmen 2 bis 3 px in Nachtblau, Petrolgrün oder Weiß), Seite vollständig per Tastatur bedienbar.
- Optionsfelder sind 13 × 13 bzw. 18 × 18 px; die Beschriftung zählt als Tippfläche (mindestens 168 × 52 bzw. 260 × 26 px), WCAG 2.5.8 erfüllt.
- Keine HEX-Änderung nötig.

## Konkrete Empfehlungen pro Gerät

**Desktop (1920 px)**
- Kein seitliches Scrollen, Inhalt 1100 px mittig; die Ränder bleiben leer. Das ist gewollt und ruhig.
- Optional (Nice-to-have): Startbereich mit `min-height: 560px` ausstatten, damit der erste Bildschirm bei 1080 px Höhe ausgewogener wirkt.
- W6 (`fetchpriority`) wirkt vor allem hier auf die gemessene Ladezeit.

**Tablet (768 px)**
- W1 umsetzen (größter Hebel dieses Audits):
  ```css
  @media (max-width: 860px) and (min-width: 561px) {
    .start img { aspect-ratio: 2 / 1; max-height: 320px; width: 100%; }
    .raster .karte { display: grid; grid-template-columns: 200px minmax(0, 1fr); column-gap: 20px; }
  }
  ```
  (Kartenaufbau wie im 560-px-Block, nur mit größerem Bild; vorher Raster-Regeln im 560-px-Block prüfen.)
- Navigation („Menü“), Warenkorb und Formulare: ohne Befund.

**Mobile (375 px, geprüft auch 320 px)**
- Kein seitliches Scrollen, Tippflächen erfüllt, Menüknopf 44 × 44 px, Titelbild 2 : 1 ohne Abschneiden wichtiger Teile.
- W2 (`srcset`) bringt hier die größte Einsparung.
- Optional N3 (Tabellenlinks etwas höher).

## Priorisierte Action-Liste

Sortiert nach rechtlichem Risiko, dann Impact pro Aufwand.

| Rang | Maßnahme | Aufwand | Impact | Rechtliches Risiko |
|---|---|---|---|---|
| 1 | C1 Strategie-Foto ersetzen (inkl. Bildliste, Bildnachweis) | mittel (Suche, Prüfung, Zuschnitt) | hoch (Regel, Themenbezug) | Regelverstoß beseitigt |
| 2 | W5 18 px → 20 px auf der Workshop-Seite | sehr gering | gering | – |
| 3 | W6 `fetchpriority="high"` auf den Produktseiten | sehr gering | mittel (Ladezeit) | – |
| 4 | W7 Serverschränke neu komprimieren | gering | gering bis mittel | – |
| 5 | W1 Tablet: Titelbild flacher, Karten waagerecht | mittel | hoch (768 px) | – |
| 6 | W2 `srcset` mit 600-px-Fassungen | mittel | hoch (Handy-Daten) | – |
| 7 | W3 Bildregel „kühle Töne, ruhig“ festlegen, dann W4, N1, N2 | hoch (Bildsuche) | mittel | gering (nur Pexels/Unsplash mit Fotografennamen) |
| 8 | N3, N4, N7 | gering | gering | – |
| 9 | N5 AVIF, N6 Musterbericht prominenter | mittel | gering | – |
| vor echtem Betrieb | C2 Impressum, Datenschutzerklärung | extern | Pflicht | hoch, wenn echt betrieben |
