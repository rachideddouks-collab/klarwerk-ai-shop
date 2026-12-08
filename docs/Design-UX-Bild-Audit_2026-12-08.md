# Design-, UX- und Bild-Audit Demo-Shop Klarwerk AI – 08.12.2026

**Geprüfter Stand:** Commit `ce5d6aa`, also schon mit den Änderungen aus der Design-Kritik vom selben Tag (K1 bis K9, siehe `docs/Design-Kritik_2026-12-08.md`).
**Methode:** lokaler Vorschau-Server (http://127.0.0.1:8000). Startseite (alle Abschnitte), `produkte/strategie.html`, `leistungen/index.html` und `warenkorb.html` bei 1920 × 1080, 768 × 1024 und 375 × 812 px; Kontraste automatisch gemessen; alle sechs Fotos einzeln in Originalauflösung angesehen; Dateien auf Größe und Metadaten geprüft; `docs/Bildliste.md`, `bildnachweis.html`, `datenschutz.html` und `impressum.html` gelesen. Statistik war während der Prüfung abgeschaltet, Browserwerte sind wiederhergestellt. Am Code und an den Bildern wurde nichts geändert.
**Rahmen:** Alle Vorschläge bleiben im freigegebenen Stil C (`CLAUDE.md`, `docs/Designsystem_Stil-C.md`): nur Palettenfarben, nur 14/16/20/28/40/56 px, Knopfregel. Wo ein Vorschlag eine Projektregel ändern würde, steht das dabei. Bildwechsel nur nach Freigabe und erst nach Eintrag in `docs/Bildliste.md` und `bildnachweis.html`.

---

## 1 · Gesamteinschätzung: 8 von 10

Für einen Demo-Shop sehr solide. Das Farbsystem ist streng und kontrastreich, die Typografie hält die sechs Größen ein, die Preise sind klar. Kein Text unterschreitet 4,5 : 1, es gibt keinen seitlichen Überlauf, und alle Bilder sind lokal, als WebP, ohne EXIF, mit Nachweis. Nach den Änderungen von heute sind Kartenhierarchie, Abschnittstrennung und Knopfgewichtung deutlich besser.

Abzüge gibt es für drei Punkte: (1) Die Bildsprache ist uneinheitlich, und zwei Motive passen inhaltlich nur schwach. (2) Am Tablet (768 px) wird die Startseite durch einspaltige Karten mit großen Bildern sehr lang. (3) Impressum und Datenschutz sind Platzhalter. Das ist für eine Übung gewollt, aber ein echtes Risiko, sobald die Seite öffentlich erreichbar ist und Konten oder Bestellungen speichert.

---

## 2 · Kritische Probleme

| Nr. | Problem | Risiko | Handlungsempfehlung |
|---|---|---|---|
| C1 | **Impressum und Datenschutzerklärung sind Platzhalter**, die Seite speichert aber Konten, Rechnungsangaben und Statistik in Supabase. Der Pfad `/klarwerk-ai-shop/` in `404.html` deutet auf eine öffentliche Veröffentlichung hin (z. B. GitHub Pages). | Hoch, **falls öffentlich erreichbar**: Impressumspflicht (§ 5 DDG), Informationspflicht (Art. 13 DSGVO); Abmahnrisiko | Entweder (a) die öffentliche Seite deutlich als Kursübung kennzeichnen **und** Registrieren sowie Bestellen dort sperren, oder (b) ein vollständiges Impressum und eine Datenschutzerklärung ergänzen: verantwortliche Stelle, Zweck und Rechtsgrundlage je Verarbeitung, Supabase als Auftragsverarbeiter mit Serverstandort, Speicherdauer, Betroffenenrechte. Keine Rechtsberatung: bitte vor der Veröffentlichung juristisch prüfen lassen. |

Weitere kritische Punkte (Urheberrecht, Personenrechte, eingebettete Medien) wurden **nicht gefunden**:
- Alle sechs Fotos stammen von Pexels und sind mit Quelle, Urheber, Lizenz und Abrufdatum belegt; die Nachweise liegen in `bilder-original/`.
- Auf keinem Foto ist eine Person erkennbar (nur Hände auf dem Tablet-Foto, eine unscharfe Silhouette als Spiegelung auf der Planungstafel). Es sind keine Marken oder Logos lesbar.
- Es gibt keine eingebetteten Medien (kein YouTube, kein Maps, kein iframe) und keine Schriften oder Skripte von fremden Servern; die Content-Security-Policy erlaubt nur `'self'` und die eigene Supabase-Adresse.

---

## 3 · Wichtige Verbesserungen

| Nr. | Bereich | Problem | Lösung |
|---|---|---|---|
| W1 | Bild Strategie (Planungstafel) | Inhaltlich schwach: Die Haftzettel heißen „Fun Fact“, „How-to“, „Product“, das ist Redaktionsplanung für soziale Medien und keine KI-Strategie. Dazu kommt **Urheber „Walls.io“ (Firmenkonto)**: Die Projektregel verlangt einen namentlich genannten Fotografen (das Pixabay-Konto wurde aus diesem Grund verworfen). | Ersetzen, siehe Bild-Tabelle (Abschnitt 5). Bis dahin die Abweichung in `docs/Bildliste.md` begründen oder bewusst freigeben. |
| W2 | Bildsprache gesamt | Drei Stimmungen gemischt: dunkelblau-leuchtend (Titelbild, Tablet), hell-neutral (Planungstafel, Besprechungsraum, Server) und grau im Studio (Roboterarm). Auf der Startseite stehen die fünf Karten nebeneinander, und der Bruch fällt auf. | Kriterium für die Bildauswahl festlegen: **kühl, entsättigt, Blau- und Grautöne, ohne Personen, ruhiger Hintergrund**. Das passt zu Nachtblau #12284C und Petrolgrün #0B6B73. Tausch nur für die Ausreißer (W1, W3); alternativ alle Bilder beim Zuschnitt einheitlich leicht entsättigen (Änderung in der Bildliste vermerken). |
| W3 | Bild Head of AI (Besprechungsraum) | Weitwinkel von unten: stürzende Linien, die Decke nimmt ein Drittel des Bildes ein; ein leerer Raum transportiert „Führung auf Zeit“ kaum. | Motiv mit Bezug zu Steuerung oder Entscheidung ohne Personen, siehe Abschnitt 5; oder dasselbe Foto enger zuschneiden (Tisch und Bildschirm, ohne Decke). |
| W4 | Startseite bei 768 px (Tablet) | Karten einspaltig mit 705 px breitem 16 : 9-Bild (ca. 400 px hoch). Fünf Paketkarten plus drei Bundles ergeben sehr viel Scrollweg; das Titelbild ist 705 × 529 px groß, im ersten Bildschirm (1024 px) ist nur der Startbereich zu sehen. | Zwischen 561 und 860 px: Karten **zweispaltig** (wie heute schon 861 bis 1000 px) und Titelbild im Format 2 : 1 wie am Handy (siehe Abschnitt 6). Achtung: `CLAUDE.md` legt „bis 860 px eine Spalte“ fest, also Regeländerung mit Freigabe. |
| W5 | Warenkorb bis 960 px | Die neue Zeile „Gesamtbetrag inkl. 19 % MwSt.“ ist ein `<p>` und erbt dessen `max-width` (gemessen 557 von 705 px). Ihre nachtblaue Oberlinie endet deshalb sichtbar vor der Linie der Artikelliste darüber. | In `css/klarwerk.css` bei `.korb-kurzsumme` `max-width: none;` ergänzen. |
| W6 | Datenschutz-Seite, Abschnitt A/B-Test | Der Text beschreibt Testvarianten; ob gerade ein Test läuft, sieht man nicht. | Stand „zurzeit läuft kein Test“ oder „Test aktiv seit …“ ergänzen und bei jeder Änderung von `AB_TEST_AKTIV` in `app.js` anpassen. |

---

## 4 · Nice-to-haves

| Nr. | Bereich | Vorschlag |
|---|---|---|
| N1 | Ladezeit Bilder am Handy | Kartenbilder werden mit 104 px Breite angezeigt, geladen werden 1.200 px (ca. 11-fach). Optional eine 400-px-Variante je Bild mit `srcset`/`sizes`. Gesamtgewicht heute nur ca. 330 KB, daher kein Muss. Regeländerung („1.200 px breit“). |
| N2 | Titelbild Motiv | Die Roboterhand vor einem Lichtnetz ist eines der häufigsten KI-Stockmotive. Passend, aber austauschbar. Wenn ein Wechsel ansteht: Industrie plus Daten (siehe Abschnitt 5). |
| N3 | Aufräumen | `images/start.svg` und `produkt-1..5.svg` sind seit 30.11. nicht mehr eingebunden, werden aber noch ausgeliefert. Die CSS-Regeln `.start svg` (Zeilen 98 und 274) sind verwaist. Löschen oder ins Archiv verschieben. |
| N4 | `images/BILDNACHWEIS.txt` | Wird öffentlich ausgeliefert und erwähnt das frühere Pixabay-Titelbild. Unkritisch, aber nach `docs/` verschieben, weil die Seite `bildnachweis.html` der maßgebliche Nachweis ist. |
| N5 | Alternativtexte (SEO) | Sachlich gut, aber ohne Bezug zum Paket. Optional den Zweck aufnehmen, z. B. „Planungstafel mit Haftzetteln, Sinnbild für die KI-Roadmap“. Kurz halten (unter ca. 125 Zeichen), keine Schlagwortlisten. |
| N6 | 1920 px | Inhalt bleibt bei 1.100 px, links und rechts je ca. 410 px leer: so gewollt und gut lesbar. Das Titelbild ist dort nur 427 × 320 px groß; optional die Startspalten von 1 : 1 auf etwa 5 : 6 zugunsten des Bildes verschieben. |
| N7 | Team-Avatare | Konsistent und rechtlich unbedenklich. Rollen in 14 px brechen bei 4 Avataren um („Daten & / Automatisierung“); optional die Rollen kürzen. |

---

## 5 · Bild-für-Bild-Analyse

Alle Dateien: WebP, 1.200 px breit, nur Farbprofil (keine EXIF-Daten), Lizenz Pexels (kostenlos, Bearbeitung erlaubt, Namensnennung freiwillig). Alternativen sind **Suchbegriffe, keine geprüften Einzelfotos**: Jedes Kandidatenfoto muss vor dem Einbau die Projektprüfung durchlaufen (Fotograf namentlich, keine erkennbaren Personen, keine lesbaren Marken, Eintrag in `docs/Bildliste.md`). Unsplash ist rechtlich gleichwertig (Unsplash License: kostenlos, kommerziell, ohne Namensnennungspflicht), bisher aber nicht im Projekt genutzt; Pixabay (Pixabay Content License) nur bei namentlich genanntem Fotografen.

| Bild-Position | Themenrelevanz | Qualität | Rechtliches Risiko | Vorschlag / Alternative |
|---|---|---|---|---|
| **Titelbild Startseite** `roboterhand-netz.webp` (Tara Winstead), 1.200 × 900, 36 KB | **Gut**: KI und Vernetzung, dunkles Blau passt zu Nachtblau #12284C. Schwäche: generisches Klischee ohne Bezug zur Industrie | Scharf, ruhig, gute Kompression; Zuschnitt 4 : 3 am Desktop, 2 : 1 am Handy ohne Verlust der Hand | **Gering**: keine Personen, keine Marken | Behalten. Falls Wechsel: (1) Pexels, „robotic arm factory blue light“; (2) Pexels, „industrial automation control room“ (ohne Personen); (3) Unsplash, „smart factory data“, Unsplash License |
| **Strategie** `planungstafel-haftzettel.webp` (Walls.io), 1.200 × 675, 22 KB | **Schwach**: Zettel „Fun Fact / How-to / Product“ stehen für Social-Media-Planung, nicht für KI-Strategie; englische Wörter | Gut, geringe Schärfentiefe; unscharfe Silhouette als Spiegelung | **Gering rechtlich, aber Regelabweichung**: Firmenkonto statt namentlichem Fotografen | **Ersetzen**: (1) Pexels, „whiteboard strategy diagram“ (ohne Text); (2) Pexels, „roadmap planning sticky notes blank“; (3) Unsplash, „project roadmap wall“, Unsplash License. Auf leere oder unlesbare Zettel achten |
| **Governance** `serverschraenke-gang.webp` (Brett Sayles), 1.200 × 675, 157 KB | **Mittel**: Daten und Sicherheit ja; „Regeln, Rollen, Compliance“ nur indirekt | Sehr detailreich, daher größte Datei (unter 300 KB, in Ordnung); hell und kühl | **Gering**: keine Logos lesbar (laut Bildliste in der Vergrößerung geprüft) | Behalten oder wechseln zu: (1) Pexels, „padlock data security abstract“; (2) Pexels, „documents folder compliance desk“ (ohne Personen, ohne Text); (3) Unsplash, „server room blue“, passend zur Bildstimmung |
| **Automatisierung** `roboterarm-greifer.webp` (Pavel Danilyuk), 1.200 × 675, 19 KB | **Mittel**: Automatisierung ja, aber das Paket ist **LowCode-Software**; ein Industrieroboter weckt die Erwartung physischer Robotik | Sehr gut, ruhiger grauer Studiohintergrund; Ausschnitt oben passt | **Gering**: kein Logo | Behalten (Zielgruppe Industrie erkennt das Motiv) oder wechseln zu: (1) Pexels, „workflow diagram screen“ (unlesbarer Bildschirm); (2) Pexels, „conveyor belt automation“ ohne Herstellerschild; (3) Unsplash, „automation workflow“ |
| **Agenten & BI** `tablet-balkendiagramm.webp` (Jakub Zerdzicki), 1.200 × 675, 42 KB | **Gut**: Kennzahlen, Dashboard, Interaktion | Gut; warmes und blaues Mischlicht, leicht unruhiger Hintergrund | **Gering**: nur Hände, Hintergrundschrift unlesbar; der Pexels-Titel „businessman“ ist unerheblich | Behalten |
| **Head of AI** `besprechungsraum-leer.webp` (Jakub Zerdzicki), 1.200 × 675, 51 KB | **Schwach bis mittel**: Besprechung ja, Führung und Steuerung kaum; Petrol-Sessel passen farblich gut zu #0B6B73 | Weitwinkel mit stürzenden Linien, viel Decke | **Gering**: keine Personen, keine Marken | Enger zuschneiden (unteres Bilddrittel) oder wechseln zu: (1) Pexels, „chess pieces strategy“ (Sinnbild Steuerung); (2) Pexels, „compass on desk“; (3) Unsplash, „boardroom table“ |
| **Team-Avatare** `team-1..4.svg` | Gut: freundlich, eindeutig als Illustration erkennbar, passt zu „erfundene Personen“ | Vektor, scharf in jeder Größe | **Keins**: selbst erstellt | Behalten; `alt=""` ist richtig, weil der Name darunter steht |
| **Logo, Favicon, Icons** (SVG) | Gut | Vektor | **Keins**: selbst erstellt | Behalten |

---

## 6 · Konkrete Empfehlungen pro Gerät

### Desktop (1920 px, geprüft auch 1280 px)
- Gut: Inhaltsbreite 1.100 px, Karten drei plus zwei, Kaufkasten neben dem Bild, Zusammenfassung im Warenkorb rechts und mitlaufend.
- Optional (N6): Startbereich `grid-template-columns: 5fr 6fr`, damit das Titelbild größer wirkt.
- Bildstimmung vereinheitlichen (W2), weil am Desktop alle Karten gleichzeitig sichtbar sind.

### Tablet (768 px)
- Kopf: Anmelden, Warenkorb (mit Wort) und Menüknopf passen in eine Zeile; kein Überlauf (753 von 753 px).
- **Startseite zu lang** (W4). Vorschlag mit Freigabe:
  ```css
  @media (min-width: 561px) and (max-width: 860px) {
    .raster, .bundles { grid-template-columns: 1fr 1fr; }
    .start img { aspect-ratio: 2 / 1; object-fit: cover; }
  }
  ```
- Leistungsübersicht: Tabelle bleibt ab 701 px Tabelle; die Spalte „Paket“ bricht dreizeilig um. Optional die Spaltenbreite der Laufzeit begrenzen (`th:nth-child(2) { width: 18%; }`).
- Warenkorb: W5 (`max-width: none` für `.korb-kurzsumme`).

### Mobile (375 px, zusätzlich 320 px)
- Gut: Kein seitliches Scrollen auf allen vier Seiten, auch bei 320 px. Das Titelbild ist jetzt 343 × 172 px (2 : 1), der nächste Abschnitt beginnt bei 721 px und ist im ersten Bildschirm angeschnitten. Karten kompakt mit zugeklappten Leistungen. Menüknopf 44 × 44 px, alle Knöpfe und Felder mindestens 24 × 24 px. Formularfelder 44 px hoch, mit `autocomplete`.
- Bilder werden nicht verzerrt (`object-fit: cover`) und als WebP ausgeliefert. AVIF wäre ca. 20–30 % kleiner, lohnt sich bei ca. 330 KB Gesamtgewicht aber nicht.
- Optional N1 (kleinere Bildvarianten für die 104-px-Vorschaubilder).

---

## 7 · Farben und Barrierefreiheit (WCAG 2.1 AA)

| Prüfpunkt | Ergebnis | Hinweis |
|---|---|---|
| Textkontrast | **Erfüllt**: automatische Messung aller sichtbaren Texte (Startseite, Produktseite, Leistungen, Warenkorb), kein Wert unter 4,5 : 1 | Kennwerte: Text #1A1A1A auf #F4F6F8 ca. 16 : 1; Petrolgrün #0B6B73 auf Weiß ca. 6,2 : 1; Text leise #4A5568 auf Weiß ca. 7,5 : 1; #E1E8F4 auf Nachtblau #12284C ca. 12 : 1; Demo-Leiste #FFD966 auf #1A1A1A ca. 13 : 1 |
| Text auf Bildern | **Kein Fall**: Es gibt keinen Text über Fotos | – |
| Bedienelemente | **Erfüllt**: Feldrahmen jetzt #4A5568 (ca. 7,5 : 1), Knöpfe Petrolgrün bzw. Weiß auf Nachtblau | – |
| Pflichtfelder | **Erfüllt** seit heute (Hinweis „Bitte füllen Sie alle Felder aus …“) | – |
| Fokus | **Erfüllt laut CSS**: `:focus-visible` 3 px, auf dunklen Flächen weiß | Kein vollständiger Tastaturdurchlauf gemacht |
| Bewegung | **Erfüllt**: `prefers-reduced-motion` berücksichtigt | – |

Keine Farbänderung nötig. Falls ein Wert ersetzt werden soll, nur aus der Palette: für leise Texte #4A5568, auf dunklem Grund #E1E8F4.

---

## 8 · UX und Conversion

**Was trägt:** Ein klarer Einstieg („KI-Reifegrad-Test starten“), dann ein gefüllter Knopf beim Startworkshop als empfohlenem nächsten Schritt, Festpreise und Laufzeiten auf jeder Karte, Faktenkacheln im Service-Abschnitt (1 Person, Festpreis, 1 Werktag, 30 Tage), Gast-Bestellung ohne Konto und der Gesamtbetrag am Handy schon vor dem Formular.

**Reibungspunkte und Vorschläge:**
1. **Englische Paketnamen als Überschriften** („Conversational AI & Digital Analytics Strategy“) sind lang und für deutschsprachige Einkäufer im Mittelstand sperrig. Die deutsche Nutzenzeile steht jetzt darunter, das hilft. Weiter ginge es mit dem Kurznamen als sichtbarer Überschrift und dem englischen Namen als Unterzeile. Das wäre eine Änderung am Inhaltsmodell, braucht also eine Freigabe.
2. **Bildrelevanz** (W1, W3): Unpassende Bilder senken das Vertrauen gerade bei Beratungsleistungen.
3. **Tablet-Scrollweg** (W4).
4. **„Erstgespräch anfragen“ ist nur simuliert** (Einblendung). Für die Demo richtig. Wichtig ist, dass der Hinweis „Demo-Shop: Anfragen werden nicht versendet“ direkt am Knopf steht; in der Kontaktbox ist das schon so.
5. **Formular:** 9 Felder, alle Pflicht. Für eine echte B2B-Bestellung angemessen; „Land“ ist mit Deutschland vorbelegt, gut.

---

## 9 · Rechtliche Prüfung (Zusammenfassung)

| Thema | Befund | Empfehlung |
|---|---|---|
| Bildrechte | Alle Fotos Pexels-Lizenz, Nachweise als Bildschirmfotos und PDF gesichert, Bildnachweis-Seite im Fuß verlinkt | Keine Maßnahme; bei W1 auf namentlichen Fotografen achten |
| Bildnachweise (Credits) | Vorhanden, obwohl die Pexels-Lizenz sie nicht verlangt | – |
| Personen / Model-Release | Keine erkennbaren Personen; Team als Illustrationen erfundener Personen | – |
| Marken und Logos | Keine lesbaren Marken auf Fotos. Paketnamen sind beschreibend; „Walls.io“ erscheint nur als Urhebername | – |
| Eingebettete Medien, Cookies | Keine eingebetteten Medien; keine Cookies; localStorage für Warenkorb (technisch nötig) und Einwilligung; Statistik erst nach „Annehmen“, gleichwertige Knöpfe „Ablehnen“ und „Annehmen“ | – |
| Pflichtangaben | Impressum und Datenschutz sind Platzhalter | Siehe C1 |

---

## 10 · Priorisierte Action-Liste

Sortiert nach rechtlichem Risiko, dann Wirkung im Verhältnis zum Aufwand.

| Rang | Maßnahme | Aufwand | Wirkung | Rechtliches Risiko |
|---|---|---|---|---|
| 1 | C1: Klären, ob die Seite öffentlich erreichbar ist; dann Registrieren und Bestellen dort sperren oder Impressum und Datenschutz vervollständigen | mittel | hoch | **hoch** (falls öffentlich) |
| 2 | W5: `max-width: none` für `.korb-kurzsumme` | sehr gering | gering | – |
| 3 | W1: Strategie-Bild ersetzen (namentlicher Fotograf, passendes Motiv) | mittel (Suche, Prüfung, Bildliste, Nachweis) | mittel | gering (Regelabweichung) |
| 4 | W3: Head-of-AI-Bild enger zuschneiden oder ersetzen | gering bis mittel | mittel | – |
| 5 | W4: Tablet zweispaltig, Titelbild 2 : 1 bis 860 px | gering (CSS), Regeländerung | mittel | – |
| 6 | W2: Kriterium für die Bildstimmung in `docs/Designsystem_Stil-C.md` festhalten | gering | mittel (langfristig) | – |
| 7 | W6: Stand des A/B-Tests auf der Datenschutzseite | sehr gering | gering | gering |
| 8 | N3/N4: unbenutzte SVGs, verwaiste CSS-Regel, `BILDNACHWEIS.txt` aufräumen | gering | gering | – |
| 9 | N1, N2, N5, N6, N7 | gering bis mittel | gering | – |
