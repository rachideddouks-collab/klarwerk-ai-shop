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
