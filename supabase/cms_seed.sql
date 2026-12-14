-- =====================================================================
-- Klarwerk AI – Beispielinhalte für das Mini-CMS (Tag 56, 14.12.2026)
-- Erst schema.sql, dann cms.sql, dann diese Datei ausführen. Darf mehrfach
-- laufen: Es werden nur fehlende Zeilen eingefügt (geprüft über die Frage
-- bzw. den Text), vorhandene Einträge bleiben unverändert.
--
-- Die sieben Fragen sind die bisherige feste FAQ von service/faq.html,
-- unverändert inhaltlich übernommen (ist_kondition bei den drei Fragen, die
-- vorher data-konditionen trugen). Listen und Links aus den alten
-- <ul>/<a>-Fassungen sind zu Fließtext zusammengefasst, weil „antwort“ nur
-- reiner Text ist (Sicherheit, siehe docs/datenmodell.md, Abschnitt faq) –
-- Markdown mit sicherer Umwandlung wäre ein späterer Ausbau.
-- Der Aktionsbanner ist ein neues Beispiel (Demo-Inhalt, wie der ganze Shop).
-- =====================================================================

begin;

insert into public.faq (frage, antwort, reihenfolge, ist_kondition, status)
select * from (values
  ('Wer ist mein Ansprechpartner?',
   'Jedes Projekt hat eine verantwortliche Person aus unserem Team. Sie lernen sie im Kick-off kennen und erreichen sie bis zum Ende der Nachbetreuung direkt.',
   10, false, 'veroeffentlicht'),
  ('Kann ich Pakete kombinieren?',
   'Ja. Zum Einstieg empfehlen wir den KI-Startworkshop, danach die Pakete in dieser Reihenfolge: Strategie, Governance, Automatisierung, Agenten & BI, Head of AI. Für drei Kombinationen gibt es Bundles auf der Startseite mit rund 5 Prozent Ersparnis. Zur Anrechnung des Workshops siehe das Angebot KI-Startworkshop.',
   20, false, 'veroeffentlicht'),
  ('Was passiert nach dem Head-of-AI-Paket?',
   'Nach den 3 Monaten Mindestlaufzeit läuft das Paket monatlich weiter. Sie können mit 30 Tagen Frist zum Monatsende kündigen, frühestens zum Ende der Mindestlaufzeit.',
   30, true, 'veroeffentlicht'),
  ('Vertraulichkeit und Daten',
   'Auf Wunsch unterzeichnen wir vorab eine Vertraulichkeitsvereinbarung (NDA). Wir arbeiten mit Testdaten oder anonymisierten Daten, personenbezogene Daten sind nicht nötig. Bei Bedarf schließen wir einen Auftragsverarbeitungsvertrag nach DSGVO.',
   40, false, 'veroeffentlicht'),
  ('Zahlung und Rechnung',
   'Alle Preise verstehen sich zzgl. MwSt. Die Rechnung für ein Paket folgt nach dem Kick-off, zahlbar in 14 Tagen. Das Head-of-AI-Paket wird monatlich abgerechnet. Für den KI-Startworkshop gelten die Konditionen im Angebot. Im Demo-Shop gibt es keine Bezahlfunktion.',
   50, true, 'veroeffentlicht'),
  ('Was nicht enthalten ist',
   'Programmierung und technische Umsetzung, die über den beschriebenen Paketumfang hinausgehen, sind nicht enthalten. Rechtsberatung ist nicht enthalten: Die Berichte geben Hinweise, ersetzen aber keine anwaltliche Prüfung. Bestimmte Einspar- oder Umsatzeffekte werden nicht garantiert, Nutzenangaben sind Schätzungen.',
   60, false, 'veroeffentlicht'),
  ('Rücktritt',
   'Pakete können Sie bis 7 Tage vor Projektstart kostenlos stornieren, danach berechnen wir anteilig. Für den KI-Startworkshop gelten die Konditionen im Angebot.',
   70, true, 'veroeffentlicht')
) as neu (frage, antwort, reihenfolge, ist_kondition, status)
where not exists (select 1 from public.faq f where f.frage = neu.frage);

insert into public.aktionsbanner (text, link, sichtbar_von, sichtbar_bis, status)
select 'Jetzt kostenlos starten: der KI-Reifegrad-Test dauert rund 10 Minuten.',
       'orientierung/reifegrad-test.html', now(), now() + interval '90 days', 'veroeffentlicht'
where not exists (select 1 from public.aktionsbanner a where a.text = 'Jetzt kostenlos starten: der KI-Reifegrad-Test dauert rund 10 Minuten.');

commit;

-- ---------------------------------------------------------------------
-- Prüfen (nur im SQL Editor):
--   select faq_id, frage, reihenfolge, ist_kondition, status from public.faq order by reihenfolge;
--   select banner_id, text, link, sichtbar_von, sichtbar_bis, status from public.aktionsbanner;
-- ---------------------------------------------------------------------
