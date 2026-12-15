# Sprachfunktion im Chat – technische Dokumentation

Stand: 15.12.2026 (Tag 57). Plan: [Tag57-Plan-Sprachfunktion.md](Tag57-Plan-Sprachfunktion.md).

## Was die Funktion tut

Neben dem Eingabefeld des Chat-Assistenten gibt es einen Mikrofon-Knopf. Damit spricht der Kunde seine Frage ein.
Das Erkannte erscheint als Text im Eingabefeld. Gesendet wird wie bisher mit „Senden“ oder Enter. Ab dort läuft
die Frage genauso wie eine getippte Frage über die Funktion `chat` zu Claude.

## Ablauf

1. Klick auf den Mikrofon-Knopf (`js/chat.js`, Klasse `chat-mikrofon`): startet die Browser-Spracherkennung
   `SpeechRecognition` (bzw. `webkitSpeechRecognition`) mit `lang = "de-DE"` und `interimResults = false`.
   Der Knopf bekommt die Klasse `chat-mikrofon-aktiv` (grüne Füllung, solange der Browser zuhört).
2. Zweiter Klick stoppt die Erkennung.
3. Ergebnis (Ereignis `result`): der erkannte Text wird an das Eingabefeld angehängt, das Feld meldet `input`
   (Zähler und Höhe aktualisieren sich), der Fokus wandert ins Feld.
4. Ende der Erkennung (`end`) oder Fehler (`error`): der Knopf wird wieder inaktiv.
5. Senden: unverändert über `frage()` in `js/chat.js` → `fetch` an `…/functions/v1/chat` (Supabase-Funktion,
   `supabase/functions/chat/index.ts`). Die Funktion erhält nur Text.

Wenn der Browser die Spracherkennung nicht kennt (`SpracherkennungKlasse` ist leer), wird der Knopf
ausgeblendet (`mikrofon.hidden = true`). Tippen funktioniert in jedem Fall.

## Beteiligte Dateien

| Datei | Anteil |
|---|---|
| `website/js/chat.js` | Mikrofon-Knopf, Spracherkennung, Ereignisse, Kopfkommentar (Tag 57) und KI-Hinweis (Satz zur Spracheingabe) |
| `website/css/klarwerk.css` | Abschnitt 31: Klassen `.chat-mikrofon` und `.chat-mikrofon-aktiv` |
| `website/datenschutz.html` | Abschnitt 8 („Spracheingabe“-Absatz), Stand 15.12.2026 |
| `docs/Tag57-Plan-Sprachfunktion.md` | Plan und Begründung der Wahl |

Die Versionsmarken `?v=2026-12-15` stehen auf allen 18 Seiten (CSS und JS).

## Wohin das Audio geht

- **Unsere Seite und unsere Datenbank bekommen kein Audio.** Es wird weder gespeichert noch an Supabase oder
  Anthropic geschickt.
- **Der Browser bekommt das Audio.** Die Umwandlung in Text läuft je nach Browser unterschiedlich:
  - Chrome und Edge: über die Spracherkennung des Herstellers (Google). Das Audio geht dabei an dessen Server.
  - Safari: teils auf dem Gerät, teils über Apple. Das prüfen wir nicht im Detail.
  - Firefox: die Spracherkennung ist dort nicht eingebaut, der Knopf bleibt verborgen.
- Der Kunde erfährt das im Chat-Hinweis („Bei der Spracheingabe kann Ihr Browser Ihre Stimme an seinen Anbieter
  senden“) und in der Datenschutzerklärung, Abschnitt 8.
- Ein Vertrag mit dem Browser-Anbieter besteht nicht. Die Bedingungen des Herstellers gelten.

## Grenzen

- **Kein Dienst, den wir steuern.** Qualität, Verfügbarkeit und Datenweg hängen vom Browser ab. Eine Änderung
  dort wirkt auf uns ohne Vorwarnung.
- **Netzabhängig.** Bei Chrome braucht die Erkennung eine Verbindung zum Anbieter.
- **Nur Deutsch.** `lang` ist fest auf `de-DE`. Andere Sprachen werden nicht erkannt.
- **Eine Äußerung je Klick.** `interimResults` ist aus, es gibt kein Live-Mitschreiben und keinen Dauerbetrieb.
- **Kein Test mit echtem Mikrofon in diesem Projekt.** Die lokale Vorschau im Browser-Pane blockiert das Mikrofon.
  Geprüft wurde nur, dass der Knopf erscheint, der Klick die Erkennung startet und die Konsole fehlerfrei bleibt.
  Ein Test mit echtem Mikrofon und mit Chrome steht noch aus.

## Warum keine andere Lösung

Alle Alternativen scheitern an einer Vorgabe des Projekts (Kosten, Schlüssel, CSP, Fremdserver):
eigenes Spracherkennungsmodell (Serverkosten), bezahlte Sprachdienste wie OpenAI Realtime oder ElevenLabs
(Kosten je Minute), eine Spracherkennungs-Bibliothek von fremdem Server (CSP `script-src 'self'`) und Audio direkt
an Claude (die Messages-API nimmt kein Audio an). Die Web Speech API ist die einzige kostenlose Lösung ohne Schlüssel.

## Prüfen

1. Vorschau starten (`node .claude/vorschau-server.js`, http://127.0.0.1:8000).
2. Chat öffnen: der Mikrofon-Knopf steht neben dem Eingabefeld (in Chrome sichtbar).
3. Mikrofon-Knopf klicken, Browser-Erlaubnis erteilen, einen Satz sprechen.
4. Erwartet: der Text steht im Eingabefeld; „Senden“ beantwortet ihn wie eine getippte Frage.
5. In Firefox: der Knopf fehlt, Tippen funktioniert.
