-- =====================================================================
-- Klarwerk AI – Startdaten für Supabase
-- Quelle: Produktseiten (website/produkte/*.html), Bundles aus
-- website/js/app.js, festgehalten in docs/datenmodell.md.
-- Erst schema.sql ausführen, dann diese Datei. Darf mehrfach laufen:
-- vorhandene Produkte werden auf diese Werte gesetzt.
-- Keine Personen, Firmen oder Bestellungen: Profile entstehen nur über
-- die Registrierung.
-- =====================================================================

begin;

-- Produkte: Preise netto in Cent, Laufzeit in Wochen (Head of AI: pro Monat, mindestens 3)
insert into public.produkt
  (produkt_id, art, kurzname, name, preis_cent, laufzeit_wochen, min_menge, aktiv)
values
  ('strategie',       'paket',       'Strategie',       'Conversational AI & Digital Analytics Strategy',                         520000,  4, 1, true),
  ('governance',      'paket',       'Governance',      'Data Governance, Compliance & AI',                                       590000,  4, 1, true),
  ('automatisierung', 'paket',       'Automatisierung', 'AI Automation & LowCode Integration',                                    890000,  5, 1, true),
  ('agenten-bi',      'paket',       'Agenten & BI',    'AI Agents & Generative Business Intelligence',                          1190000,  6, 1, true),
  ('head-of-ai',      'monatspaket', 'Head of AI',      'Strategic AI Business Management (Head of AI)',                          690000, null, 3, true),
  ('startpaket',      'bundle',      'Startpaket',      'Startpaket: Strategie + Governance',                                    1060000,  8, 1, true),
  ('umsetzungspaket', 'bundle',      'Umsetzungspaket', 'Umsetzungspaket: Automatisierung + Agenten & BI',                       1980000, 11, 1, true),
  ('komplettpaket',   'bundle',      'Komplettpaket',   'Komplettpaket: Strategie, Governance, Automatisierung, Agenten & BI',  3000000, 19, 1, true)
on conflict (produkt_id) do update set
  art             = excluded.art,
  kurzname        = excluded.kurzname,
  name            = excluded.name,
  preis_cent      = excluded.preis_cent,
  laufzeit_wochen = excluded.laufzeit_wochen,
  min_menge       = excluded.min_menge,
  aktiv           = excluded.aktiv;

-- Bundle-Inhalte: genau diese Zuordnung, veraltete Zeilen der drei Bundles werden entfernt
delete from public.bundle_inhalt
where bundle_id in ('startpaket', 'umsetzungspaket', 'komplettpaket')
  and (bundle_id, paket_id) not in (
    ('startpaket', 'strategie'), ('startpaket', 'governance'),
    ('umsetzungspaket', 'automatisierung'), ('umsetzungspaket', 'agenten-bi'),
    ('komplettpaket', 'strategie'), ('komplettpaket', 'governance'),
    ('komplettpaket', 'automatisierung'), ('komplettpaket', 'agenten-bi')
  );

insert into public.bundle_inhalt (bundle_id, paket_id)
values
  ('startpaket',      'strategie'),
  ('startpaket',      'governance'),
  ('umsetzungspaket', 'automatisierung'),
  ('umsetzungspaket', 'agenten-bi'),
  ('komplettpaket',   'strategie'),
  ('komplettpaket',   'governance'),
  ('komplettpaket',   'automatisierung'),
  ('komplettpaket',   'agenten-bi')
on conflict (bundle_id, paket_id) do nothing;

commit;

-- Kontrolle (optional): Bundle-Preis und Summe der Einzelpreise
-- select b.produkt_id, b.preis_cent as bundle_cent, sum(p.preis_cent) as einzeln_cent,
--        sum(p.preis_cent) - b.preis_cent as ersparnis_cent
-- from public.produkt b
-- join public.bundle_inhalt i on i.bundle_id = b.produkt_id
-- join public.produkt p on p.produkt_id = i.paket_id
-- group by b.produkt_id, b.preis_cent
-- order by b.preis_cent;
