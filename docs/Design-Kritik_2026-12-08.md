# Design-Kritik Demo-Shop Klarwerk AI – 08.12.2026

Geprüft im lokalen Vorschau-Server (http://127.0.0.1:8000) mit dem Design-Plugin (`design-critique`, Prüfpunkte aus `accessibility-review`):
`index.html` (alle Abschnitte), `produkte/strategie.html`, `leistungen/index.html`, `warenkorb.html` (mit 1 Artikel), jeweils bei 1280 px und 375 px, zusätzlich 320 px auf seitlichen Überlauf.
Statistik war während der Prüfung abgeschaltet (keine Aufrufe an `ereignis_erfassen`); Einwilligung und Warenkorb im Browser sind wiederhergestellt. Am Code wurde nichts geändert.

Alle Vorschläge bleiben im freigegebenen Stil C: nur Farben aus der Palette, nur 14/16/20/28/40/56 px, Knopfregel (gefüllt nur die wichtigste Aktion). Gestaltungsänderungen setzt Claude erst nach Freigabe um.

## Gesamteindruck

Der Shop wirkt ruhig, seriös und gut lesbar; Preise, Laufzeiten und Kaufkasten sind klar. Die größte Schwäche ist die Startseite: Die Produktkarten haben keine eindeutige Überschrift, und die Abschnitte gehen farblich ineinander über, sodass die lange Seite (4.758 px am Desktop, 6.596 px am Handy) schwer zu gliedern ist.

## Prüfung der vorab notierten Punkte

| Nr. | Punkt aus der vorigen Sitzung | Ergebnis |
|---|---|---|
| 1 | Produktkarten mit drei Überschriften übereinander | **Bestätigt**, sogar umgekehrte Rangfolge (siehe K1) |
| 2 | Titelbild am Handy fast ein Bildschirm | **Teilweise bestätigt**: Bild 210 px hoch, nicht ein ganzer Bildschirm; aber die Orientierung beginnt erst bei 759 px, im ersten Bildschirm (812 px) ist nur der Startbereich zu sehen (K6) |
| 3 | Bundle-Karten textlastig | **Bestätigt am Desktop** (bis zu sieben Textblöcke je Karte); am Handy zugeklappt und unauffällig (K4) |
| 4 | Fakten-Leiste fehlt nach dem Start | **Bestätigt**: Festpreis, Laufzeit und Antwortzeit stehen verstreut in drei Abschnitten, die Antwortzeit nur im Service-Text (K5) |
| 5 | Abschnitte schwer zu unterscheiden | **Bestätigt** und gemessen (K2) |

## Priorisierte Liste (wichtigste zuerst)

### K1 · Startseite, Produktkarten: Überschrift unklar, Rangfolge umgekehrt
- **Problem:** Jede Karte hat Kategorie (14 px), Paketname als `h3` (16 px, unterstrichener Link, zwei Zeilen) und Nutzenzeile (20 px fett). Die Nutzenzeile ist ein `<p>`, sieht aber wie die Überschrift aus; die echte Überschrift ist das kleinste der drei Elemente.
- **Begründung:** Das Auge springt zur Nutzenzeile, Screenreader und Suchmaschinen nennen aber den englischen Namen; drei überschriftartige Zeilen kosten Platz und Ruhe.
- **Vorschlag:** Rangfolge umdrehen, ohne Inhalt zu streichen: `h3` mit Paketnamen auf 20 px (Nachtblau, Unterstreichung erst beim Überfahren wie bisher bei `:hover`), Nutzenzeile auf 16 px normal in Text-Farbe #1A1A1A, Kategorie bleibt 14 px. Ergebnis: eine klare Überschrift, darunter ein Satz Nutzen. Bundle-Karten haben bereits `h3` mit 20 px, damit wären beide Kartentypen gleich (siehe K4).

### K2 · Startseite: Abschnitte gehen ineinander über
- **Problem:** Gemessene Hintergründe: Start Nachtblau, Orientierung Hellblau #E4ECF7, Leistungspakete **und** Bundles Hellgrau (ein Block von 2.419 px), Service Weiß, Über uns Hellgrau, Kontakt Hellgrau. Weiß und Hellgrau (#FFF / #F4F6F8) sind kaum zu unterscheiden; Über uns und Kontakt haben dieselbe Fläche ohne Trennung.
- **Begründung:** Ohne sichtbare Grenzen fehlen Ruhepunkte beim Scrollen, und die Bundles wirken wie ein Anhang der Paketkarten.
- **Vorschlag:** Abschnitte streng abwechselnd Weiß und Hellgrau und an jeder Grenze eine 1-px-Linie #D5DBE3. Bundles als eigener Abschnitt mit `h2` (40 px, Balken) statt `h3` in der Paket-Sektion. Damit bleibt jede Fläche in der Palette. Zusätzlich die Orientierung von Hellblau auf Weiß stellen, weil Hellblau laut Designsystem nur für Kontaktbox und Bundle-Hinweis vorgesehen ist (Abweichung, siehe K9).

### K3 · Startseite, Knöpfe: acht gefüllte „In den Warenkorb“ überstrahlen den empfohlenen Einstieg
- **Problem:** Im Produktbereich stehen acht gefüllte petrolgrüne Knöpfe; der KI-Startworkshop (laut `CLAUDE.md` der einzige empfohlene Einstieg) hat nur einen Rahmenknopf, „Alle Pakete im Vergleich“ ebenfalls.
- **Begründung:** Die Knopfregel sagt „gefüllt nur die wichtigste Aktion“; auf der Startseite ist das der Test bzw. der Workshop, nicht der Sofortkauf von acht Angeboten.
- **Vorschlag:** Auf den Karten der Startseite „In den Warenkorb“ als Rahmenknopf (volle Breite bleibt), gefüllt nur im Kaufkasten der Produktseite und im Warenkorb. Funktion und `data-id` bleiben gleich. Hinweis: Das berührt die zuletzt (Tag 52) zurückgebaute Knopffarbe; bitte bewusst entscheiden.

### K4 · Startseite, Bundle-Karten: textlastig am Desktop
- **Problem:** Eine Bundle-Karte enthält Kategorie mit Wochen, Titel, Häkchenliste mit Links, Satz zur Reihenfolge, Ausschluss in 14 px, Ersparnis-Etikett, Preis, „statt“-Preis. Beim Komplettpaket ist der Ausschluss drei Zeilen lang; „Reihenfolge: wie oben genannt.“ verweist auf etwas, das auf der Karte nicht steht.
- **Begründung:** Die gleich hohen Karten werden von der längsten bestimmt, Preis und Ersparnis rutschen nach unten und gehen im Text unter.
- **Vorschlag (Regeln „Reihenfolge als Satz“ und „Keine Rechtsberatung“ bleiben):** (a) Ersparnis-Etikett direkt neben die Kategoriezeile oben stellen, damit der Vorteil zuerst gelesen wird; (b) beim Komplettpaket „Reihenfolge: Strategie, Governance, Automatisierung, Agenten & BI.“ statt „wie oben genannt“; (c) den Satz „Laufende Lizenz- und Betriebskosten sind nicht im Preis“ einmal in den Bundle-Einleitungstext ziehen (er gilt für Umsetzungs- und Komplettpaket) und auf den Karten nur „Keine Rechtsberatung.“ bzw. „Head of AI nicht enthalten.“ lassen. (c) ist eine Textänderung, bitte prüfen, ob sie zu „Jede Information gehört in genau einen Bereich“ passt.

### K5 · Startseite: Fakten-Leiste nach dem Start fehlt, Service-Abschnitt ist dünn
- **Problem:** Die stärksten Verkaufsargumente (Festpreis, feste Laufzeit, Antwort innerhalb 1 Werktag, 30 Tage Support) stehen in einem einzigen Satz im Service-Abschnitt, der sonst nur aus zwei Rahmenknöpfen besteht.
- **Begründung:** B2B-Einkäufer suchen genau diese Zusagen zuerst; im Fließtext weit unten werden sie überlesen.
- **Vorschlag:** Den Service-Abschnitt zur Fakten-Leiste umbauen statt eine zweite Stelle zu schaffen (Regel „genau ein Bereich“): drei bis vier Kacheln in einer Zeile, je eine große Angabe in 28 px Nachtblau („Festpreis“, „1 Werktag“, „30 Tage“) mit einer Zeile 14 px darunter; darunter die zwei Rahmenknöpfe. Bis 560 px zwei Spalten. Alternativ direkt unter dem Start auf Nachtblau mit Teal-Ziffern (#6FC2C9, so im Designsystem vorgesehen), dann entfällt der Satz im Service-Abschnitt.

### K6 · Startseite am Handy: erster Bildschirm zeigt nur den Startbereich
- **Problem:** Bei 375 × 812 px enden die Knöpfe bei 497 px, das Titelbild (210 px hoch) folgt, der nächste Abschnitt beginnt bei 759 px. Das Bild ist außerdem schmaler als die Knöpfe darüber und wirkt dadurch eingerückt.
- **Begründung:** Ohne Anschnitt des nächsten Abschnitts fehlt am Handy der Hinweis, dass es weitergeht; das Bild trägt dort keine Information.
- **Vorschlag:** Bis 560 px das Bild auf volle Inhaltsbreite und flacher zuschneiden (16 : 9 per `object-fit`, etwa 190 px hoch bei 343 px Breite) oder bis 560 px ganz ausblenden. Ausblenden ist die einfachere Lösung; das Bild bleibt am Desktop.

### K7 · Warenkorb am Handy: Gesamtbetrag erst nach dem ganzen Formular
- **Problem:** Bis 960 px steht die Zusammenfassung (Gesamtbetrag 6.188,00 €) unter dem Formular mit neun Feldern; wer bestellt, sieht den Endpreis erst ganz unten.
- **Begründung:** Den Gesamtbetrag vor dem Ausfüllen zu kennen, senkt Abbrüche und ist im Handel üblich.
- **Vorschlag:** Bis 960 px Reihenfolge „Ihre Auswahl → Zusammenfassung → Rechnungsangaben → Knopf ‚Demo-Bestellung absenden‘“. Der gefüllte Knopf steht dann am Ende des Formulars, wo er gebraucht wird; am Desktop bleibt alles wie jetzt.

### K8 · Leistungsübersicht: Überschriften ohne Balken
- **Problem:** Die beiden `h2` („Laufzeit, Ergebnis und Preis“, „Optionale Zusatzleistungen“) haben 20 px und keinen kurzen Balken; auf Produktseite und Startseite haben alle `h2` den Balken.
- **Begründung:** Regel „kurzer Balken über jeder h2“; die Seite wirkt dadurch wie aus einem anderen Baukasten.
- **Vorschlag:** Balken wie auf der Produktseite ergänzen (20 px Größe kann bleiben).

### K9 · Kleinere Abweichungen vom Designsystem
| Stelle | Abweichung | Vorschlag |
|---|---|---|
| Fußbereich, `footer .klein` | Farbe #C9D6EA steht nicht in der Palette | Hell auf dunkel #E1E8F4 (Kontrast steigt) |
| Formularfelder (Warenkorb, Konto) | Rahmen #6B7685 nicht in der Palette | Text leise #4A5568 (7,5 : 1, erfüllt 3 : 1 sicher) |
| Orientierung (Startseite) | Hellblau #E4ECF7 als Abschnittsfläche, laut Designsystem nur Kontaktbox und Bundle-Hinweis | Weiß oder Hellgrau, siehe K2 |
| Kopf auf `warenkorb.html` | Warenkorb-Link (aktuelle Seite) weiß gefüllt neben dem weiß gefüllten „Erstgespräch“: zwei gefüllte Knöpfe auf dunklem Grund | Aktuelle Seite mit Rahmen und Unterstrich markieren wie bei der Navigation |
| Paketkarten vs. Bundle-Karten | `h3` 16 px vs. 20 px | Einheitlich 20 px (mit K1 erledigt) |

## Was gut funktioniert
- Startbereich: klare Botschaft, ein gefüllter Hauptknopf, Rahmenknopf daneben, Knopfregel sauber umgesetzt.
- Produktseite: Bild und Kaufkasten nebeneinander, drei Abschnitte mit Balken, Vergleichstabelle wird am Handy zu gut lesbaren Karten.
- Preise einheitlich 28 px fett in Nachtblau mit „zzgl. MwSt.“, sonst kein Kleingedrucktes.
- Nur die sechs erlaubten Schriftgrößen im Einsatz (gemessen: 14, 16, 20, 28, 40, 56 px).
- Mobile Karten kompakt mit kleinem Bild und zugeklappten Leistungen; Kopf mit Warenkorb und 44-px-Menüknopf.
- Kein seitlicher Überlauf bei 320 px auf allen vier Seiten.

## Barrierefreiheit (WCAG 2.1 AA)

| Prüfpunkt | Ergebnis | Hinweis / Vorschlag |
|---|---|---|
| Textkontrast 1.4.3 | **Erfüllt**: automatische Prüfung aller sichtbaren Texte auf den vier Seiten (375 px) fand nichts unter 4,5 : 1 | Hover-Zustände und Text auf Bildern nicht geprüft |
| Kontrast Bedienelemente 1.4.11 | **Erfüllt**: Feldrahmen #6B7685 auf Weiß ca. 4,6 : 1, Knöpfe Petrolgrün/Nachtblau | Farbe in die Palette holen, siehe K9 |
| Pflichtfelder 3.3.2 | **Mangel**: Im Formular „Rechnungsangaben“ sind 7 von 8 Feldern `required`, aber nirgends sichtbar gekennzeichnet | Einen Satz in 14 px über dem Formular: „Alle Felder außer Land sind Pflichtfelder.“ (kein Sternchen-Code nötig) |
| Zielgröße 2.5.8 | **Erfüllt**: Alle Knöpfe und Felder mindestens 24 × 24 px, Menüknopf 44 × 44 px. Brotkrumen-Links sind nur 20 px hoch, erfüllt über die Abstandsregel | Bei Gelegenheit `padding-block: 2px` für die Brotkrumen |
| Fokus sichtbar 2.4.7 | **Erfüllt (laut CSS)**: `:focus-visible` mit 3-px-Rahmen, auf dunklen Flächen weiß | Kein vollständiger Tastaturdurchlauf gemacht |
| Überspringen-Link 2.4.1 | **Erfüllt**: „Zum Inhalt springen“ vorhanden | – |
| Bilder 1.1.1 | **Erfüllt**: Produktbilder mit Alternativtext, verlinkte Kartenbilder sind `aria-hidden` und nicht fokussierbar (Name steht im `h3`-Link), Avatare `alt=""` | – |
| Überschriftenstruktur 1.3.1 | **Hinweis**: Auf den Karten ist die optisch stärkste Zeile (Nutzen) keine Überschrift | Mit K1 gelöst |
| Umbruch 1.4.10 | **Erfüllt**: kein seitliches Scrollen bei 320 px | – |
| Bewegung | **Erfüllt**: `prefers-reduced-motion` für Scrollen und Einblendung berücksichtigt | – |
| Eingabezweck 1.3.5 | **Erfüllt**: `autocomplete` an allen Rechnungsfeldern | – |

## Empfohlene Reihenfolge der Umsetzung
1. K1 Kartenüberschrift (größte Wirkung, kleine CSS-Änderung)
2. K2 Abschnitte trennen (mit K9 Orientierung)
3. Pflichtfeld-Hinweis im Warenkorb (Barrierefreiheit, ein Satz)
4. K5 Fakten-Leiste
5. K7 Warenkorb-Reihenfolge am Handy
6. K4 Bundle-Karten, K6 Titelbild am Handy, K8 Balken, K3 Knopfgewichtung, übrige K9-Punkte
