# Abnahme-Checkliste (Stand 30.11.2026)

| Anforderung | Ergebnis |
|---|---|
| Alles erfunden, keine echten Firmen/Kundendaten | erfüllt |
| Keine externen Server, keine Google Fonts | erfüllt (0 externe Verweise in CSS, HTML) |
| Schrift lokal (Source Sans 3) | erfüllt |
| Demo-Hinweis oben auf jeder Seite | erfüllt (30.11.2026: 16 von 16 Seiten) |
| Impressum und Datenschutz als Platzhalter | erfüllt (eigene Seiten `impressum.html` und `datenschutz.html`, im Fußbereich jeder Seite verlinkt) |
| Keine Bezahlfunktion | erfüllt (Warenkorb-Seite mit „Demo-Bestellung absenden“: speichert seit 02.12.2026 eine Demo-Bestellung mit Rechnungsangaben und leert den Warenkorb, nichts wird geliefert oder bezahlt) |
| Warenkorb (26.11.2026, nach Design-Überarbeitung) | geprüft in headless Chrome: Zähler, doppelter Klick erhöht die Menge nicht, Monate für Head of AI ändern, Entfernen, Demo-Bestellung leert den Warenkorb, früher gespeicherte höhere Mengen werden auf 1 begrenzt; Summen nachgerechnet (Strategie + 3 Monate Head of AI: 25.900,00 € netto, 4.921,00 € MwSt., 30.821,00 € gesamt). 30.11.2026: keine doppelten Leistungen und Bundle-Hinweis, alle Kombinationen automatisiert im Browser geprüft |
| Fünf feste Produkte, Preise netto, „zzgl. MwSt.“ | erfüllt |
| Alle Bilder lizenzfrei, Bildnachweis | erfüllt (30.11.2026: sechs Fotos unter Pexels-Lizenz, Angaben in `docs/Bildliste.md`, Seite `bildnachweis.html` im Fußbereich aller 16 Seiten verlinkt; übrige Grafiken selbst erstellt) |
| Bilder optimiert (30.11.2026) | erfüllt: WebP, 1200 px breit, 19 bis 157 KB (Grenze 300 KB), ohne EXIF und Standort; alle Bilder mit width/height, unterhalb des ersten Bildschirms `loading="lazy"`; alle 16 Seiten bei 320 und 1440 px ohne seitliches Überlaufen, Konsole ohne Fehler |
| Alternativtexte für Bilder | erfüllt (kein Bild ohne Alt-Attribut; die vier Team-Avatare sind Schmuck und haben leeren Alt-Text, der Name steht darunter) |
| Sprache der Seiten (lang=de) | erfüllt |
| Links und Anker | geprüft 30.11.2026 nach der zweiten Prüfung auf allen 16 Seiten: keine defekten internen Links oder Sprungmarken; alle Seiten bei 320, 375, 768 und 1366 px ohne seitliches Überlaufen und ohne Skriptfehler. „Zurück zur Orientierung“ auf `potenzial-check.html` führt seit 26.11.2026 zur Orientierung der Startseite (vorher zur Service-Seite) |
| Kontrast WCAG AA | Text auf Weiß 17,4 : 1 · Hinweise 7,5 : 1 · Weiß auf Nachtblau 14,7 : 1 · Weiß auf Petrolgrün 6,2 : 1 · Hell auf Nachtblau 11,9 : 1 · Text auf Hellblau (Kontaktbox) 14,6 : 1 · Petrolgrün auf Hellblau 5,2 : 1 (alle über 4,5 : 1) |
| Tippflächen | keine Links, Knöpfe oder Aufklapper unter 24 px Höhe (Links im Fließtext ausgenommen) |
| Schriftgrößen | sechs Stufen: 14, 16, 20, 28, 40, 56 px (Mindestschrift 14 px) |
| Responsive (320 bis 1440 px) | geprüft in headless Chrome am 26.11.2026: alle 15 Seiten bei 320, 390, 768, 900, 1024, 1366 und 1440 px ohne seitliches Überlaufen. 30.11.2026 nach dem Prüfbericht: 15 Seiten bei 320, 390, 768 und 1366 px sowie 45 neue Screenshots, die Seiten scrollen nicht seitlich; auf der Angebotsseite lassen sich die Tabellen bei schmalen Handys innerhalb ihres Kastens schieben (offen) |
| Tastaturbedienung | Sprunglink, sichtbarer Fokus; manuelle Prüfung auf echtem Gerät offen |
| Test auf echten Geräten | Handy: 30.11.2026 von Hand an der Online-Seite geprüft, in Ordnung (Bilder auf Start- und Produktseiten, Seite Bildnachweis, Menü, Warenkorb, kein seitliches Schieben). Erneut am 30.11.2026 an der Fassung mit neuem Titelbild (Commit ee4a2bf): in Ordnung. Weitere Geräte nicht geprüft |
| Impressum/Datenschutz mit echten Texten | Texte vollständig (08.12.2026); Name, Anschrift, E-Mail und Aufsichtsbehörde noch in eckigen Klammern |
