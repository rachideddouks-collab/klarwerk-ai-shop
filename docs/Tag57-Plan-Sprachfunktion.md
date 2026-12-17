# Tag 57 – Sprachfunktion für den Chat: Plan

Stand: 15.12.2026. Bezug: `Tag57_Aufgabe_Sprachfunktion_im_Chat.pdf`, Präsentation „ERP, CRM, Skills und Voice
Agents“ (Tag 57). Schritt 1 der Aufgabe (Plan) – steht fest, bevor gebaut wird.

## Auftrag (aus der Mail der Geschäftsführung)

Kunden sollen ihre Frage im Chat einsprechen können, statt sie zu tippen. Das Gesprochene soll als Text im Chat
ankommen und ganz normal beantwortet werden. Bedingungen: kostenlos (keine neuen kostenpflichtigen Dienste),
kein Schlüssel und kein Passwort in Code oder Repository, Prüfung der Datenschutzfolgen, bis Ende des Tages
lauffähig und technisch dokumentiert.

## Architektur-Rahmen (warum die Auswahl so eng ist)

Der Shop ist eine rein statische Website auf GitHub Pages, ohne eigenen Server. Der Chat läuft über `js/chat.js`
im Browser und die Supabase-Funktion `chat` (nur Text, Claude Haiku 5.5). Die Content-Security-Policy erlaubt nur
`'self'` und die eigene Supabase-Adresse – kein Fremdskript, kein CDN, kein neuer externer Dienst.

Das schließt aus:

- **Eigenes gehostetes Spracherkennungsmodell** (z. B. Whisper selbst betreiben): braucht einen Server mit
  Rechenleistung, verursacht laufende Kosten – widerspricht „kostenlos“.
- **Bezahlte Cloud-Sprachdienste** (OpenAI Realtime, ElevenLabs, Google Gemini Live, Amazon Nova – aus der
  Präsentation, Block 6): für Voice-Agents am Telefon gedacht, kosten Cent je Minute – nicht kostenlos.
- **Eine fremde JavaScript-Bibliothek für Spracherkennung**: müsste von einem externen Server geladen werden –
  verstößt gegen die Content-Security-Policy und die Regel „nichts von fremden Servern laden“.
- **Audio direkt an Claude schicken**: Die Messages-API von Claude nimmt Text, Bilder und PDFs entgegen, aber
  kein Audio – technisch nicht möglich, ohne einen zusätzlichen Umwandlungsschritt (wieder ein Dienst).

## Lösungsentwurf

Einzige Möglichkeit, die „kostenlos“, „kein Schlüssel“ und „kein neuer Dienst“ gleichzeitig erfüllt: die
**Web Speech API des Browsers** (`SpeechRecognition` bzw. `webkitSpeechRecognition`). Das ist eine in Chrome,
Edge und Safari eingebaute Funktion des Browsers selbst – kein Code von einem fremden Server, keine Bibliothek,
kein Schlüssel, keine Kosten für uns.

### Ablauf

1. Ein Mikrofon-Knopf erscheint im bestehenden Chatfenster (`js/chat.js`) neben dem Eingabefeld.
2. Klick startet die Spracherkennung (`lang="de-DE"`); der Knopf zeigt einen Hör-Status an (z. B. „Höre zu …“).
3. Das erkannte Ergebnis (`onresult`) kommt als Text in das bestehende Eingabefeld – wird nicht automatisch
   abgeschickt. Der Kunde sieht den Text, kann ihn korrigieren und drückt wie gewohnt „Senden“.
4. Ab dort läuft die Frage exakt wie eine getippte Frage weiter: über die Funktion `chat` zu Claude Haiku 5.5,
   Antwort kommt wie bisher zurück. Am Antwortweg ändert sich nichts.
5. Kein Audio wird gespeichert oder an Supabase geschickt – nur der bereits erkannte Text verlässt den Browser,
   genau wie beim Tippen.
6. Unterstützt der Browser `SpeechRecognition` nicht (z. B. Firefox Desktop ohne eigene Umsetzung), bleibt der
   Mikrofon-Knopf ausgeblendet oder zeigt einen Hinweis „Spracheingabe in diesem Browser nicht verfügbar, bitte
   tippen“. Tippen funktioniert in jedem Browser unverändert weiter.
7. Die Mikrofon-Erlaubnis fragt der Browser selbst über sein natives Berechtigungsfenster ab; ein zusätzlicher
   Mechanismus auf der Seite ist dafür nicht nötig.

### Wichtige Einschränkung (Grundlage für Schritt 3, Datenschutz)

Bei Chrome und Edge läuft die eigentliche Umwandlung Sprache→Text über die Cloud-Spracherkennung des jeweiligen
Browser-Herstellers (bei Chrome z. B. Google-Server). Das Mikrofon-Audio verlässt dabei das Gerät des Kunden und
geht an diesen Anbieter, nicht an uns oder Supabase. Das lässt sich ohne einen eigenen, kostenpflichtigen Dienst
technisch nicht vermeiden. Safari verhält sich teils anders (eher geräteintern). Dieser Datenfluss existiert
unabhängig von unserem Code, sobald der Kunde den Mikrofon-Knopf nutzt, und gehört deshalb transparent in den
Chat-Hinweis und die Datenschutzerklärung (Schritt 3 der Aufgabe, noch offen).

## Weitere Schritte (noch nicht umgesetzt)

- **Schritt 2 (Umsetzen):** Mikrofon-Knopf und Logik in `js/chat.js` bauen, auf `develop`, Test: gesprochene
  Frage erscheint als Text und wird beantwortet.
- **Schritt 3 (Datenschutz):** Chat-Hinweis vor der ersten Frage und Datenschutzerklärung Abschnitt 8
  (Chat-Assistent) um die Spracherkennung durch den Browser-Hersteller ergänzen.
- **Schritt 4 (Dokumentation):** Technische Doku-Datei mit Ablauf, beteiligten Dateien, Audio-Weg und Grenzen.

## Entscheidungen und Begründung (Schritt für Schritt)

Jede Zeile beantwortet: Welche Entscheidung stand an, was haben wir gewählt, und warum.

### Auftrag verstehen

1. **Entscheidung:** Was genau soll die Funktion leisten?
   **Gewählt:** Gesprochene Frage wird als Text in den Chat gebracht und wie eine getippte Frage beantwortet.
   **Warum:** Das ist der Kern der Mail. Eine Antwort per Sprache (Text-to-Speech) war nicht verlangt und hätte zusätzliche Dienste gebraucht.

2. **Entscheidung:** Welche Randbedingungen gelten?
   **Gewählt:** Kostenlos, kein Schlüssel im Repository, kein neuer Dienst, Datenschutz prüfen, bis Tagesende lauffähig und dokumentiert.
   **Warum:** So steht es in der Mail und im Aufgabenblatt. Sie bestimmen, welche Lösungen überhaupt in Frage kommen.

3. **Entscheidung:** Darf das Ergebnis auch „nicht umsetzbar“ sein?
   **Gewählt:** Wir haben zuerst geprüft, ob eine Umsetzung mit der bestehenden Architektur möglich ist, bevor wir eine Lösung festgelegt haben.
   **Warum:** Das Aufgabenblatt erlaubt dieses Ergebnis, solange es begründet ist. Eine erzwungene Lösung wäre schlechter als eine ehrliche Absage.

### Architektur-Rahmen

4. **Entscheidung:** Wo läuft die Spracherkennung?
   **Gewählt:** Im Browser des Kunden (Web Speech API, `SpeechRecognition`).
   **Warum:** Es ist die einzige Option, die gleichzeitig kostenlos ist, keinen Schlüssel braucht und ohne fremden Server auskommt.

5. **Entscheidung:** Eigenes Spracherkennungsmodell auf unserem Server?
   **Gewählt:** Nein.
   **Warum:** Serverbetrieb verursacht laufende Kosten. Das widerspricht „kostenlos“.

6. **Entscheidung:** Bezahlter Sprachdienst (OpenAI Realtime, ElevenLabs, Google Gemini Live, Amazon Nova)?
   **Gewählt:** Nein.
   **Warum:** Diese Dienste kosten je Minute und sind für Telefon-Agenten gedacht. Das passt nicht zu „kostenlos“.

7. **Entscheidung:** Fremde JavaScript-Bibliothek für Spracherkennung?
   **Gewählt:** Nein.
   **Warum:** Die Content-Security-Policy erlaubt nur eigene Skripte (`script-src 'self'`). Außerdem regelt das Projekt, dass nichts von fremden Servern geladen wird.

8. **Entscheidung:** Audio direkt an Claude schicken?
   **Gewählt:** Nein.
   **Warum:** Die Messages-API nimmt keine Audiodaten an. Dafür bräuchten wir wieder einen Umwandlungsdienst.

### Ablauf der Funktion

9. **Entscheidung:** Wo sitzt der Mikrofon-Knopf?
   **Gewählt:** Neben dem Eingabefeld im Chatfenster.
   **Warum:** Dort tippt der Kunde ohnehin. Ein Knopf an dieser Stelle ist selbsterklärend und ändert die Oberfläche nur minimal.

10. **Entscheidung:** Wird die erkannte Frage automatisch abgeschickt?
    **Gewählt:** Nein, der Text landet im Eingabefeld, und der Kunde sendet selbst.
    **Warum:** Spracherkennung macht Fehler. Der Kunde soll den Text prüfen und korrigieren können, bevor er an die KI geht.

11. **Entscheidung:** Welche Sprache?
    **Gewählt:** Deutsch (`de-DE`), fest eingestellt.
    **Warum:** Der Shop und der Chat sind auf Deutsch. Eine Auswahl wäre eine Funktion, die niemand verlangt hat.

12. **Entscheidung:** Einzelne Äußerung oder laufende Erkennung?
    **Gewählt:** Einzelne Äußerung, `interimResults` aus.
    **Warum:** Eine Frage pro Klick ist einfacher, verständlicher und fehlerärmer. Live-Mitschreiben hätte mehr Oberfläche und Fehlerfälle gebracht.

13. **Entscheidung:** Was passiert im Browser ohne Unterstützung?
    **Gewählt:** Der Knopf wird ausgeblendet, Tippen bleibt.
    **Warum:** Der Kunde soll nie vor einem toten Knopf stehen. Tippen funktioniert überall.

14. **Entscheidung:** Wie wird die Mikrofon-Erlaubnis abgefragt?
    **Gewählt:** Durch den Browser selbst (natives Fenster).
    **Warum:** Eine eigene Abfrage wäre unnötig und stünde nicht zuverlässig in der Sicherheitsrichtlinie des Browsers.

15. **Entscheidung:** Wird Audio gespeichert oder an Supabase geschickt?
    **Gewählt:** Nein, nur der erkannte Text geht an die Funktion `chat`.
    **Warum:** Datensparsamkeit. Der Text ist ohnehin das, was ein Kunde auch tippen würde.

### Datenschutz (Schritt 3)

16. **Entscheidung:** Entsteht ein neuer Datenfluss?
    **Gewählt:** Ja. Bei Chrome und Edge läuft die Umwandlung über den Browser-Hersteller.
    **Warum:** Das haben wir am Plan festgemacht, nicht am Code vermutet. Ein neuer Empfänger ist ein neuer Datenfluss, und das verlangt die Projektregel.

17. **Entscheidung:** Muss die Datenschutzerklärung geändert werden?
    **Gewählt:** Ja, Abschnitt 8 bekommt einen Absatz zur Spracheingabe, das Stand-Datum wird aktualisiert.
    **Warum:** Der Browser-Anbieter ist Empfänger der Stimme. Die Pflicht zur Information (Art. 13 DSGVO) gilt auch dafür.

18. **Entscheidung:** Muss der Chat-Hinweis geändert werden?
    **Gewählt:** Ja, mit einem Satz, dass der Browser die Stimme an seinen Anbieter senden kann.
    **Warum:** Der Hinweis steht direkt vor der ersten Frage, dort soll der Kunde es vor dem Sprechen lesen.

19. **Entscheidung:** Wird ein Vertrag mit dem Browser-Anbieter nötig?
    **Gewählt:** Nein. Wir haben keinen Einfluss, der Anbieter ist nicht unser Auftragsverarbeiter.
    **Warum:** Der Anbieter verarbeitet die Stimme für sich selbst. Das wird in der Erklärung offen benannt, statt es zu verschleiern.

### Dokumentation (Schritt 4)

20. **Entscheidung:** Wo liegt die Dokumentation?
    **Gewählt:** Als Datei im Ordner `docs`, eine Datei für den Plan und eine für die technische Beschreibung.
    **Warum:** Das Aufgabenblatt verlangt eine Datei im Projekt, die anderen erklärt, wie die Funktion arbeitet.

21. **Entscheidung:** Was steht in der Doku?
    **Gewählt:** Ablauf, beteiligte Dateien, Audio-Weg, Grenzen, Prüfanleitung.
    **Warum:** Das sind die vier Punkte, die das Aufgabenblatt nennt, plus eine Anleitung, damit jemand die Funktion selbst prüfen kann.

### Umsetzung und Veröffentlichung

22. **Entscheidung:** Auf welchem Branch wird gebaut?
    **Gewählt:** `develop`.
    **Warum:** Der Shop ist live aus `main`. Dort darf nichts Ungetestetes landen.

23. **Entscheidung:** Wann wird auf `main` übernommen?
    **Gewählt:** Erst nach dem Test mit echtem Mikrofon.
    **Warum:** Die Vorschau im Browser-Pane blockiert das Mikrofon. Der Test durch dich war die einzige Prüfung mit echter Spracheingabe.

24. **Entscheidung:** Wie werden Versionsmarken gesetzt?
    **Gewählt:** Alle 18 Seiten erhalten das Datum `2026-12-15`.
    **Warum:** Das Projekt verlangt, dass nach jeder CSS- oder JS-Änderung alle Seiten die neue Marke bekommen, damit der Browser keine alte Datei zeigt.

25. **Entscheidung:** Was passiert mit der Tag-56-Checkliste im Repository?
    **Gewählt:** Die Adresse des Kursanbieters ist geschwärzt, das PDF ist committet.
    **Warum:** Das Projekt verbietet persönliche Daten im Repository. Die Adresse brauchte die Checkliste nicht, die Häkchen und der übrige Inhalt blieben unverändert.

26. **Entscheidung:** Der Scratch-Ordner `docs/_pdf_tmp/`?
    **Gewählt:** Vom Nutzer gelöscht.
    **Warum:** Er enthielt nur Zwischenstände und gehört nicht ins Repository.

### Offene Punkte (nicht Teil von Tag 57)

- Test in Firefox und Safari steht aus.
- Platzhalter für Name und Anschrift der verantwortlichen Person in Impressum und Datenschutz sind noch offen.
- Rechtliche Prüfung der Datenschutzformulierung durch eine Fachperson steht aus.
