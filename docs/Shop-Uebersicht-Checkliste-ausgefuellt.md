# KI-MANAGER · TAG 41 BIS 55 · CHECKLISTE

## Shop-Übersicht: Das gehört in deinen Shop

Ausgefüllt am 14.12.2026, Code-Stand `d3baa9d`. Begründungen zu den beiden offenen Punkten stehen in Klammern;
Einzelheiten und Belege in `docs/Shop-Uebersicht-Checkliste.md`.

## 1 · Grundlagen und Design

☑ Name, Unternehmen und Produkte sind erfunden: keine echte Marke, keine echten Kundendaten.
☑ Mindestens drei Produkte, jeweils mit Name, Preis und Beschreibung.
☑ Der Shop ist für jeden erkennbar als Demo gekennzeichnet.
☑ Texte sind gut lesbar: Kontrast mindestens 4,5 : 1 für normalen Text.
☑ Header (Kopfbereich), Navigation (Menü) und Footer (Fußbereich) sind auf allen Seiten vorhanden.
☑ In der Handyansicht scrollt nichts seitlich, und das Menü öffnet und schließt.

## 2 · Produktseiten und Bilder

☑ Jedes Produkt hat eine eigene Seite: Jede Karte führt zu ihrer Seite, und der Weg zurück klappt.
☑ Name, Preis und Texte der Produkte kommen aus deiner Datenbank bei Supabase.
☐ Bei den Preisen steht „inkl. MwSt." und, ob Versandkosten anfallen … (Klarwerk ist ein B2B-Shop: Preise stehen
  bewusst netto „zzgl. MwSt.", kein Versand, weil es Beratungspakete sind, keine versendete Ware)
☑ Startseite und Produktseiten zeigen passende Bilder statt Platzhaltern.
☑ Jedes Bild hat einen passenden Alternativtext (reine Schmuckbilder einen leeren) sowie Breite und Höhe.
☑ KI-Bilder sind gekennzeichnet, falls es gesetzlich vorgeschrieben ist. (entfällt: nur echte Fotos, keine KI-Bilder)

## 3 · Warenkorb und Demo-Bestellung

☑ Der Zähler im Header zeigt die Anzahl der Artikel im Warenkorb.
☑ Der Warenkorb bleibt bei Seitenwechsel und Neuladen erhalten (lokaler Speicher); gespeichert wird erst beim
  Hinzufügen und nur die Artikel.
☑ Preise werden in Cent gerechnet und deutsch angezeigt, z. B. 89,90 €.
☑ Die Warenkorb-Seite zeigt alle Artikel mit Menge ändern, Entfernen und Summe (mit „zzgl. MwSt." statt
  „inkl. MwSt.", siehe B2B-Hinweis oben).
☑ „Demo-Bestellung absenden" zeigt eine Bestätigung und leert den Warenkorb. (funktioniert, ist aber seit
  08.12.2026 öffentlich abgeschaltet, nur in der lokalen Vorschau aktiv – siehe Bereich 4)

## 4 · Datenbank, Konto und Rollen

☑ Dein Supabase-Projekt liegt in einer Region in Europa, am besten in Frankfurt (Central EU).
☑ Registrieren, Anmelden, Mein Konto und Abmelden funktionieren. (Anmelden/Mein Konto/Abmelden ja; Registrieren
  ist seit 08.12.2026 öffentlich abgeschaltet, bis Name und Anschrift der verantwortlichen Person in Impressum
  und Datenschutzerklärung eingetragen sind – bestehende Konten können sich weiter anmelden)
☑ Es gibt zwei Testkonten: eines als Kunde, eines mit der Rolle admin. (14.12.2026 geprüft: `test@klarwerk.example`
  mit Zugriff auf die Verwaltung, `kunde-test@klarwerk.example` mit „Kein Zugriff")
☑ Im Website-Code stehen nur Project URL und Publishable Key, nie der Secret Key oder das Datenbank-Passwort.

## 5 · Statistik und Einwilligung

☑ Banner mit „Ablehnen" und „Annehmen", gleich groß; vor „Annehmen" wird nichts gesendet.
☑ Im Footer jeder Seite steht „Datenschutz-Einstellungen" zum Widerrufen.
☑ Gezählt wird mindestens, wenn jemand eine Seite aufruft, eine Produktseite ansieht, etwas in den Warenkorb legt
  oder daraus entfernt, den Warenkorb ansieht und eine Demo-Bestellung abschickt.
☑ In den Ereignissen stehen nie Namen, E-Mail-Adressen, IP-Adresse, Konto-ID oder Eingaben; von der Adresse nur
  der Pfad.
☑ Die Ereignisse landen in einer eigenen Tabelle: Eintragen darf jeder, lesen und löschen nur der Admin; gelöscht
  wird nach 30 Tagen.

## 6 · Chatbot

☑ Vor der ersten Frage zeigt das Chatfenster: Du chattest mit einer KI, keine persönlichen Daten eingeben,
  Speicherdauer des Chats.
☑ Er antwortet nur mit Angaben aus deinem Shop und erfindet nichts; die Produkte liest er aktuell aus der
  Datenbank, nur lesend und nur öffentliche Daten.
☑ Er bleibt bei seiner Rolle und beim Thema Shop und antwortet kurz, ohne Markdown, in der Sprache der Frage.
☑ Er leitet Fragen zu Bestellungen, Reklamationen und den Wunsch nach einem Menschen an deinen Kontakt weiter;
  bei „Ich will einen Menschen" erscheint das Kontaktformular, und die Anfrage wird in der Datenbank gespeichert.
☑ Kostenbremse: höchstens 500 Zeichen je Frage, nur die letzten 10 Nachrichten, kurze Antworten, Haiku 5.5/Sonnet.
☑ Die Funktion chat bei Supabase antwortet nur deiner Website.
☑ Protokoll je Antwort: Gesprächs-ID, Tokens, Kosten, Status und Antwortzeit; E-Mail-Adressen und Telefonnummern
  ersetzt, Texte nach 30 Tagen gelöscht.
☑ Der API-Schlüssel steht nur als Secret in Supabase, in keiner Datei und nicht im Repository.
☑ Der Chat antwortet im Live-Shop.

## 7 · Admin-Bereich

☑ Die Verwaltungsseite ist nur für die Rolle admin zugänglich.
☑ Tab „Statistik": Kennzahlen (mindestens Warenkorb-Quote, Bestellquote und Abbruch im Warenkorb). Die Zahlen
  rechnet die Datenbank aus, der Admin wird nicht mitgezählt.
☑ Bereich Chatbot: Kosten, Tokens und Fehler aus dem Chat-Protokoll sowie die eingegangenen Kontaktanfragen.

## 8 · Rechtstexte

☑ Datenschutzerklärung nach Art. 13 DSGVO: je Verarbeitung Zweck, Rechtsgrundlage, Empfänger, Drittland und
  Speicherdauer, dazu Verantwortlicher als Platzhalter, Rechte, Widerspruch, Beschwerderecht und Stand-Datum.
☑ Hosting, Datenbank, Chatbot und Kontaktformular kommen darin vor; sie passt zum Code und nennt nichts, was dein
  Shop nicht nutzt.
☑ Impressum nach § 5 DDG mit allen Pflichtangaben, Platzhaltern in eckigen Klammern und Demo-Hinweis; keine echte
  Adresse, kein OS-Link.
☑ Impressum und Datenschutz stehen im Footer jeder Seite, mit einem Klick erreichbar, auch auf dem Handy; gibt es
  eine Seite „Bildnachweis", ist sie dort ebenfalls verlinkt.

---

**Zwei offene Punkte, beide bewusst und dokumentiert, keine technischen Lücken:**

1. Preise stehen netto „zzgl. MwSt." statt brutto „inkl. MwSt.", weil Klarwerk ein B2B-Beratungsshop ist
   (CLAUDE.md) – für B2B-Angebote so üblich und korrekt.
2. Registrieren und Demo-Bestellung sind seit 08.12.2026 öffentlich abgeschaltet, bis Name und Anschrift der
   verantwortlichen Person in Impressum und Datenschutzerklärung eingetragen sind.
