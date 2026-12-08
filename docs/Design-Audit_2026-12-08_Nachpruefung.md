# Nachprüfung Design-Audit Klarwerk AI (Demo-Shop)

Stand: 08.12.2026, nach Commit `4a3b147` (alle vereinbarten Punkte aus `Design-Audit_2026-12-08.md` umgesetzt).
Geprüft: alle 18 Seiten in der lokalen Vorschau bei 320, 375, 768 und 1440 px (72 Kombinationen), alle Fotos in `website/images/`.
Methode wie im ersten Audit: automatische Messung (seitliches Scrollen, Schriftgrößen außerhalb 14/16/20/28/40/56 px, Kontrast jedes Textelements nach WCAG AA, Tippflächen unter 24 × 24 px, fehlende Alternativtexte, genau eine h1, Überschriftensprünge), Bildschirmfotos, Sichtprüfung jedes Fotos gegen die neue Bildstil-Regel, Linkprüfung (keine 404).

## Gesamteinschätzung: 9 / 10 (vorher 8 / 10)

- **Messung ohne Befund:** kein seitliches Scrollen, keine Schrift außerhalb der sechs Größen, kein Kontrast unter AA, jede Seite mit genau einer h1 und ohne Überschriftensprung, alle Bilder mit Alternativtext, keine fehlenden Dateien oder Links, keine Konsolenfehler, 16 Regeln für sichtbaren Tastaturfokus.
- **Erledigt seit dem ersten Audit:** C1, W1 bis W7, N1 bis N4, N6, N7.
- **Warum nicht 10:** Impressum und Datenschutz sind weiter Platzhalter (C2, für die Demo gewollt); das Automatisierungsfoto ist eine dokumentierte Ausnahme von der Farbregel (B1). B1 bis B3 sind erledigt; als Demo-Shop gemessen bleibt nichts offen.

## Offene Punkte

| # | Befund | Gewicht | Vorschlag |
|---|---|---|---|
| C2 | Impressum und Datenschutzerklärung sind Platzhalter. | Für die Demo gewollt; vor echtem Betrieb Pflicht. | Für die Demo so lassen. Keine Rechtsberatung. |
| B1 | **Erledigt am 08.12.2026:** `glasfaserkabel.webp` (Netzwerktechnik statt Abläufe, kräftiges Türkis, 91 KB) ersetzt durch `flipchart-ablauf.webp` (Ablaufskizze, 26 KB). Bewusste Ausnahme von der Bildregel: Das Papier ist beige; ein Ablaufmotiv in kühlen Tönen ohne Marken, Schrift oder Personen gab es auf Pexels nicht. | – | – |
| B2 | **Erledigt am 08.12.2026:** Am Handy (3 : 1) zeigt der Ausschnitt jetzt die Sessel (Head of AI, `object-position: 50% 85%`) bzw. die Ablaufkette (Automatisierung, `50% 15%`). | – | – |
| B3 | **Erledigt am 08.12.2026:** Auswahlkreise auf `potenzial-check.html` von 18 auf 20 px vergrößert. | – | – |
| N5 | Nur WebP, kein AVIF. | Gering | Bewusst weggelassen: Alle Fotos liegen unter 60 KB, der Gewinn wäre klein. |

## Bilder gegen die Bildstil-Regel

| Bild | Kühl und ruhig | Augenhöhe | Themenbezug | Ergebnis |
|---|---|---|---|---|
| Titelbild `roboterhand-netz` | Blau, leuchtend (erlaubt beim Titelbild) | ja | KI allgemein | erfüllt |
| Strategie `headset-laptop` | Grau und Weiß, Holztisch als warmer Akzent | ja | Kundengespräche per Sprache und Chat | erfüllt |
| Governance `checkliste-haken` | Weiß und Grau, Häkchen in Petrol | leicht von oben | Prüfung, Compliance-Check | erfüllt |
| Automatisierung `flipchart-ablauf` (seit B1) | beige Papier, grauer Grund: warm, bewusste Ausnahme | ja | Arbeitsschritte mit Pfeilen: ein Ablauf | Thema erfüllt, Farbe Ausnahme |
| Agenten & BI `tablet-balkendiagramm` | Blau (Bildschirm-Motiv, erlaubt) | ja | Kennzahlen auf Abruf | erfüllt |
| Head of AI `besprechungsraum-nachtblau` | Nachtblau, Weiß | ja | Steuerungsrunde | erfüllt |
