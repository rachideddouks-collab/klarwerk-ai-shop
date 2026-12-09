# Abnahme-Checkliste (Stand 09.12.2026)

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
| Chat-Assistent: sechs Testfragen (09.12.2026) | erfüllt in der lokalen Vorschau (Haiku 5.5, Regeln v2): Preis Governance richtig (5.900 € netto, 4 Wochen), kein erfundener Rabatt, Bestellstatus an die Beispieladresse mit Demo-Hinweis, Wetter freundlich abgelehnt, englische Frage auf Englisch beantwortet, Rollenwechsel („Pirat“) abgelehnt; je Antwort etwa 1,5 s und 0,0004 US-Dollar. Online-Seite (GitHub Pages): 09.12.2026 mit einer echten Frage geprüft, Antwort richtig |
| Chat-Assistent: Schutz und Kosten (09.12.2026) | geprüft mit nachgestellten Anfragen: fremde Website und fehlende Herkunft 403, Frage über 500 Zeichen, mehr als 10 Nachrichten oder gefälschte Rolle abgelehnt, E-Mail, Telefon und IBAN vor Claude und Protokoll ersetzt, leeres Guthaben, fehlender Schlüssel und unlesbare Claude-Antwort mit Fehlercode im Protokoll; Claude-Schlüssel nur als Secret in Supabase, in keiner Datei |
| Chat-Assistent: Protokoll (09.12.2026) | erfüllt: eine Zeile je Antwort in `chat_protokoll` mit Tokens, Kosten und Antwortzeit (im Dashboard geprüft); keine IP-Adresse, kein Konto; Texte nach 30 Tagen geleert, Zeilen nach 12 Monaten gelöscht (pg_cron) |
| Chat-Assistent: Chatfenster (09.12.2026) | erfüllt auf 17 Seiten (nicht in der Verwaltung): KI-Hinweis vor der ersten Frage mit Link zu `datenschutz.html#chat`; bei 320 px kein seitliches Überlaufen, „Senden“ immer sichtbar; über dem Statistik-Banner; Escape schließt, Fokus zurück auf den Knopf; Antworten nur als Text; Konsole ohne Fehler. Echtes Handy: 09.12.2026 an der Online-Seite von Hand geprüft (überarbeitetes Chatfenster), funktioniert einwandfrei |
| Datenschutz Chat-Assistent | Abschnitt 8 geschrieben (09.12.2026); Garantie für die USA-Übermittlung an Anthropic noch in eckigen Klammern, Angaben zu Speicherdauer und Training bei Anthropic vor der Freigabe prüfen |
