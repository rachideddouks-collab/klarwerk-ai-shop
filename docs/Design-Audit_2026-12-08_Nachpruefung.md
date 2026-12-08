# Nachprüfung Design-Audit Klarwerk AI (Demo-Shop)

Stand: 08.12.2026, nach Commit `4a3b147` (alle vereinbarten Punkte aus `Design-Audit_2026-12-08.md` umgesetzt).
Geprüft: alle 18 Seiten in der lokalen Vorschau bei 320, 375, 768 und 1440 px (72 Kombinationen), alle Fotos in `website/images/`.
Methode wie im ersten Audit: automatische Messung (seitliches Scrollen, Schriftgrößen außerhalb 14/16/20/28/40/56 px, Kontrast jedes Textelements nach WCAG AA, Tippflächen unter 24 × 24 px, fehlende Alternativtexte, genau eine h1, Überschriftensprünge), Bildschirmfotos, Sichtprüfung jedes Fotos gegen die neue Bildstil-Regel, Linkprüfung (keine 404).

## Gesamteinschätzung: 9 / 10 (vorher 8 / 10)

- **Messung ohne Befund:** kein seitliches Scrollen, keine Schrift außerhalb der sechs Größen, kein Kontrast unter AA, jede Seite mit genau einer h1 und ohne Überschriftensprung, alle Bilder mit Alternativtext, keine fehlenden Dateien oder Links, keine Konsolenfehler, 16 Regeln für sichtbaren Tastaturfokus.
- **Erledigt seit dem ersten Audit:** C1, W1 bis W7, N1 bis N4, N6, N7.
- **Warum nicht 10:** Impressum und Datenschutz sind weiter Platzhalter (C2, für die Demo gewollt); das Automatisierungsfoto ist eine dokumentierte Ausnahme von der Farbregel (B1).

## Offene Punkte

| # | Befund | Gewicht | Vorschlag |
|---|---|---|---|
| C2 | Impressum und Datenschutzerklärung sind Platzhalter. | Für die Demo gewollt; vor echtem Betrieb Pflicht. | Für die Demo so lassen. Keine Rechtsberatung. |
| B1 | **Erledigt am 08.12.2026:** `glasfaserkabel.webp` (Netzwerktechnik statt Abläufe, kräftiges Türkis, 91 KB) ersetzt durch `flipchart-ablauf.webp` (Ablaufskizze, 26 KB). Bewusste Ausnahme von der Bildregel: Das Papier ist beige; ein Ablaufmotiv in kühlen Tönen ohne Marken, Schrift oder Personen gab es auf Pexels nicht. | – | – |
| B2 | Head of AI am Handy (3 : 1): Die Sessel sind unten angeschnitten, Tisch und Raum bleiben erkennbar. | Gering | Optional `object-position` für dieses Bild am Handy etwas tiefer setzen. |
| B3 | `potenzial-check.html`: Auswahlkreise „Online / Vor Ort“ sind 18 × 18 px. Die Beschriftung ist anklickbar (242 × 26 px), WCAG 2.5.8 ist damit erfüllt. | Gering | Optional Kreise auf 20 px vergrößern. |
| N5 | Nur WebP, kein AVIF. | Gering | Weglassen; Gewinn bei Dateien unter 100 KB klein. |

## Bilder gegen die Bildstil-Regel

| Bild | Kühl und ruhig | Augenhöhe | Themenbezug | Ergebnis |
|---|---|---|---|---|
| Titelbild `roboterhand-netz` | Blau, leuchtend (erlaubt beim Titelbild) | ja | KI allgemein | erfüllt |
| Strategie `headset-laptop` | Grau und Weiß, Holztisch als warmer Akzent | ja | Kundengespräche per Sprache und Chat | erfüllt |
| Governance `checkliste-haken` | Weiß und Grau, Häkchen in Petrol | leicht von oben | Prüfung, Compliance-Check | erfüllt |
| Automatisierung `flipchart-ablauf` (seit B1) | beige Papier, grauer Grund: warm, bewusste Ausnahme | ja | Arbeitsschritte mit Pfeilen: ein Ablauf | Thema erfüllt, Farbe Ausnahme |
| Agenten & BI `tablet-balkendiagramm` | Blau (Bildschirm-Motiv, erlaubt) | ja | Kennzahlen auf Abruf | erfüllt |
| Head of AI `besprechungsraum-nachtblau` | Nachtblau, Weiß | ja | Steuerungsrunde | erfüllt |
