-- =====================================================================
-- Klarwerk AI – Rechte-Test (RLS) für Supabase
-- Prüft als Besucher, Kunde und Admin, was erlaubt ist und was nicht,
-- dazu den Registrierungs-Trigger mit Namen und mit zu langem Namen
-- und das Bestellen über bestellung_anlegen (Gast und Kunde: Preise,
-- Prüfungen, Bestellgrenzen; Nr. 50 bis 73).
-- Voraussetzung: schema.sql und seed.sql sind gelaufen, das Testkonto
-- test@klarwerk.example existiert.
-- Alle Testdaten und Änderungen werden am Ende zurückgenommen. Übrig
-- bleibt nur die Ergebnisliste als temporäre Tabelle dieser Sitzung.
-- Darf beliebig oft laufen. Spalte ok: ja = wie erwartet.
-- =====================================================================

drop table if exists pg_temp.rls_ergebnis;
create temp table rls_ergebnis (
  nr        int,
  rolle     text,
  versuch   text,
  erwartet  text,
  ergebnis  text
);

-- Führt eine Abfrage in einer Rolle aus und gibt die Zeilenzahl zurück,
-- oder 'verweigert' (fehlendes Recht oder Policy) bzw. 'Prüfregel'.
create or replace function pg_temp.als(p_rolle text, p_uid uuid, p_sql text)
returns text
language plpgsql
as $f$
declare
  n bigint;
begin
  begin
    perform set_config('request.jwt.claims',
      json_build_object('sub', p_uid, 'role', p_rolle)::text, true);
    execute format('set local role %I', p_rolle);
    execute p_sql into n;
    reset role;
    return n::text;
  exception
    when insufficient_privilege then
      reset role;
      return 'verweigert';
    when check_violation then
      reset role;
      return 'Prüfregel';
    when others then
      reset role;
      return 'Fehler: ' || sqlerrm;
  end;
end;
$f$;

-- Baut den Aufruf von bestellung_anlegen für pg_temp.als: 1 = angelegt
create or replace function pg_temp.bestell(p_artikel jsonb, p_kontakt jsonb)
returns text
language sql
as $f$
  select format('select (public.bestellung_anlegen(%L::jsonb, %L::jsonb) is not null)::int', p_artikel, p_kontakt);
$f$;

do $$
declare
  k          jsonb := jsonb_build_object('vorname', 'Gast', 'nachname', 'Test', 'email', 'gast1@klarwerk.example',
                        'firma', 'Testfirma Gast GmbH', 'strasse', 'Teststraße 4', 'plz', '01234', 'ort', 'Teststadt', 'land', 'DE');
  s1         jsonb := '[{"id": "strategie", "menge": 1}]';
  n_fehlt    int;
  kunde      uuid;
  fremd      uuid := gen_random_uuid();
  mit_name   uuid := gen_random_uuid();
  lang_name  uuid := gen_random_uuid();
  f_kunde    int;
  f_fremd    int;
  b_kunde    int;
  b_fremd    int;
  n_prod_aktiv int;
  n_bi_aktiv   int;
  n_prod       int;
  n_prof       int;
  n_best       int;
  n_best_k     int;
  n_pos_k      int;
  r rls_ergebnis[] := '{}';
begin
  select id into kunde from auth.users where email = 'test@klarwerk.example';
  if kunde is null then
    insert into rls_ergebnis values (0, '–', 'Testkonto test@klarwerk.example fehlt', '–', 'Abbruch');
    return;
  end if;

  begin
    -- Testdaten (werden am Ende zurückgenommen)
    update public.profiles set rolle = 'kunde' where id = kunde;
    update public.produkt set aktiv = false where produkt_id = 'komplettpaket';

    insert into auth.users (id, email, aud, role, raw_user_meta_data)
    values (fremd, 'fremd@klarwerk.example', 'authenticated', 'authenticated', '{}'::jsonb);

    insert into public.firma (name) values ('Testfirma Kunde GmbH') returning firma_id into f_kunde;
    insert into public.firma (name) values ('Testfirma Fremd GmbH') returning firma_id into f_fremd;
    update public.profiles set firma_id = f_kunde where id = kunde;
    update public.profiles set firma_id = f_fremd where id = fremd;

    insert into public.bestellung (profile_id, kontakt_vorname, kontakt_nachname, kontakt_email, rechnung_firmenname, rechnung_strasse, rechnung_plz,
      rechnung_ort, rechnung_land, zwischensumme_cent, mwst_satz, mwst_cent, gesamt_cent)
    values (kunde, 'Kunde', 'Test', 'kunde-alt@klarwerk.example', 'Testfirma Kunde GmbH', 'Teststraße 1', '01234', 'Teststadt', 'DE', 520000, 19, 98800, 618800)
    returning bestellung_id into b_kunde;
    insert into public.bestellung (profile_id, kontakt_vorname, kontakt_nachname, kontakt_email, rechnung_firmenname, rechnung_strasse, rechnung_plz,
      rechnung_ort, rechnung_land, zwischensumme_cent, mwst_satz, mwst_cent, gesamt_cent)
    values (fremd, 'Fremd', 'Test', 'fremd@klarwerk.example', 'Testfirma Fremd GmbH', 'Teststraße 2', '01234', 'Teststadt', 'DE', 520000, 19, 98800, 618800)
    returning bestellung_id into b_fremd;
    insert into public.bestellposition values (b_kunde, 1, 'strategie', 'Conversational AI & Digital Analytics Strategy', 1, 520000, 4);
    insert into public.bestellposition values (b_fremd, 1, 'strategie', 'Conversational AI & Digital Analytics Strategy', 1, 520000, 4);

    -- Erwartete Zahlen aus Sicht der Datenbank (ohne RLS)
    select count(*) into n_prod_aktiv from public.produkt where aktiv;
    select count(*) into n_bi_aktiv from public.bundle_inhalt i join public.produkt p on p.produkt_id = i.bundle_id where p.aktiv;
    select count(*) into n_prod from public.produkt;
    select count(*) into n_prof from public.profiles;
    select count(*) into n_best from public.bestellung;
    select count(*) into n_best_k from public.bestellung where profile_id = kunde;
    select count(*) into n_pos_k from public.bestellposition bp join public.bestellung b using (bestellung_id) where b.profile_id = kunde;

    -- Besucher (anon)
    r := r || row(1, 'Besucher', 'Aktive Produkte lesen', n_prod_aktiv::text,
      pg_temp.als('anon', null, 'select count(*) from public.produkt'))::rls_ergebnis;
    r := r || row(2, 'Besucher', 'Inhalt aktiver Bundles lesen', n_bi_aktiv::text,
      pg_temp.als('anon', null, 'select count(*) from public.bundle_inhalt'))::rls_ergebnis;
    r := r || row(3, 'Besucher', 'Profile lesen', 'verweigert',
      pg_temp.als('anon', null, 'select count(*) from public.profiles'))::rls_ergebnis;
    r := r || row(4, 'Besucher', 'Firmen lesen', 'verweigert',
      pg_temp.als('anon', null, 'select count(*) from public.firma'))::rls_ergebnis;
    r := r || row(5, 'Besucher', 'Bestellungen lesen', 'verweigert',
      pg_temp.als('anon', null, 'select count(*) from public.bestellung'))::rls_ergebnis;
    r := r || row(6, 'Besucher', 'Bestellpositionen lesen', 'verweigert',
      pg_temp.als('anon', null, 'select count(*) from public.bestellposition'))::rls_ergebnis;
    r := r || row(7, 'Besucher', 'Preis ändern', 'verweigert',
      pg_temp.als('anon', null, 'with x as (update public.produkt set preis_cent = 1 returning 1) select count(*) from x'))::rls_ergebnis;
    r := r || row(8, 'Besucher', 'ist_admin() aufrufen', 'verweigert',
      pg_temp.als('anon', null, 'select public.ist_admin()::int'))::rls_ergebnis;

    -- Kunde (authenticated, rolle = kunde)
    r := r || row(10, 'Kunde', 'Nur aktive Produkte lesen', n_prod_aktiv::text,
      pg_temp.als('authenticated', kunde, 'select count(*) from public.produkt'))::rls_ergebnis;
    r := r || row(11, 'Kunde', 'Profile lesen (nur das eigene)', '1',
      pg_temp.als('authenticated', kunde, 'select count(*) from public.profiles'))::rls_ergebnis;
    r := r || row(12, 'Kunde', 'Eigenen Namen ändern', '1',
      pg_temp.als('authenticated', kunde, format('with x as (update public.profiles set vorname = %L where id = %L returning 1) select count(*) from x', 'Test', kunde)))::rls_ergebnis;
    r := r || row(13, 'Kunde', 'Eigene Adresse ändern', '1',
      pg_temp.als('authenticated', kunde, format('with x as (update public.profiles set strasse = %L, plz = %L, ort = %L where id = %L returning 1) select count(*) from x', 'Teststraße 3', '01234', 'Teststadt', kunde)))::rls_ergebnis;
    r := r || row(14, 'Kunde', 'Sich selbst zum Admin machen', 'verweigert',
      pg_temp.als('authenticated', kunde, format('with x as (update public.profiles set rolle = %L where id = %L returning 1) select count(*) from x', 'admin', kunde)))::rls_ergebnis;
    r := r || row(15, 'Kunde', 'Eigene Firma umstellen', 'verweigert',
      pg_temp.als('authenticated', kunde, format('with x as (update public.profiles set firma_id = %s where id = %L returning 1) select count(*) from x', f_fremd, kunde)))::rls_ergebnis;
    r := r || row(16, 'Kunde', 'Fremdes Profil ändern', '0',
      pg_temp.als('authenticated', kunde, format('with x as (update public.profiles set vorname = %L where id = %L returning 1) select count(*) from x', 'X', fremd)))::rls_ergebnis;
    r := r || row(17, 'Kunde', 'PLZ mit 30 Zeichen speichern', 'Prüfregel',
      pg_temp.als('authenticated', kunde, format('with x as (update public.profiles set plz = %L where id = %L returning 1) select count(*) from x', repeat('1', 30), kunde)))::rls_ergebnis;
    r := r || row(18, 'Kunde', 'Firmen lesen (nur die eigene)', '1',
      pg_temp.als('authenticated', kunde, 'select count(*) from public.firma'))::rls_ergebnis;
    r := r || row(19, 'Kunde', 'Bestellungen lesen (nur eigene)', n_best_k::text,
      pg_temp.als('authenticated', kunde, 'select count(*) from public.bestellung'))::rls_ergebnis;
    r := r || row(20, 'Kunde', 'Fremde Bestellung lesen', '0',
      pg_temp.als('authenticated', kunde, format('select count(*) from public.bestellung where bestellung_id = %s', b_fremd)))::rls_ergebnis;
    r := r || row(21, 'Kunde', 'Bestellpositionen lesen (nur eigene)', n_pos_k::text,
      pg_temp.als('authenticated', kunde, 'select count(*) from public.bestellposition'))::rls_ergebnis;
    r := r || row(22, 'Kunde', 'Fremde Bestellpositionen lesen', '0',
      pg_temp.als('authenticated', kunde, format('select count(*) from public.bestellposition where bestellung_id = %s', b_fremd)))::rls_ergebnis;
    r := r || row(23, 'Kunde', 'Bestellung anlegen', 'verweigert',
      pg_temp.als('authenticated', kunde, format('with x as (insert into public.bestellung (profile_id, kontakt_vorname, kontakt_nachname, kontakt_email, rechnung_firmenname, rechnung_strasse, rechnung_plz, rechnung_ort, rechnung_land, zwischensumme_cent, mwst_satz, mwst_cent, gesamt_cent) values (%L, %L, %L, %L, %L, %L, 0, 19, 0, 0) returning 1) select count(*) from x', kunde, 'A', 'B', '01234', 'C', 'DE')))::rls_ergebnis;
    r := r || row(24, 'Kunde', 'Eigene Bestellung ändern', 'verweigert',
      pg_temp.als('authenticated', kunde, format('with x as (update public.bestellung set status = %L where bestellung_id = %s returning 1) select count(*) from x', 'storniert', b_kunde)))::rls_ergebnis;
    r := r || row(25, 'Kunde', 'Preis ändern', '0',
      pg_temp.als('authenticated', kunde, 'with x as (update public.produkt set preis_cent = 1 returning 1) select count(*) from x'))::rls_ergebnis;
    r := r || row(26, 'Kunde', 'Produkt anlegen', 'verweigert',
      pg_temp.als('authenticated', kunde, 'with x as (insert into public.produkt (produkt_id, art, kurzname, name, preis_cent, laufzeit_wochen) values (''gratis'', ''paket'', ''Gratis'', ''Gratis'', 0, 1) returning 1) select count(*) from x'))::rls_ergebnis;
    r := r || row(27, 'Kunde', 'Produkt löschen', '0',
      pg_temp.als('authenticated', kunde, 'with x as (delete from public.produkt returning 1) select count(*) from x'))::rls_ergebnis;
    r := r || row(28, 'Kunde', 'Bundle-Inhalt löschen', '0',
      pg_temp.als('authenticated', kunde, 'with x as (delete from public.bundle_inhalt returning 1) select count(*) from x'))::rls_ergebnis;

    -- Bestellen über bestellung_anlegen (Gast = anon)
    r := r || row(50, 'Gast', 'Bestellen mit gefälschtem Preis (1 Cent)', '1',
      pg_temp.als('anon', null, pg_temp.bestell('[{"id": "strategie", "menge": 1, "preis": 1}]', k)))::rls_ergebnis;
    r := r || row(51, 'Gast', 'Gespeicherter Betrag kommt aus der Datenbank',
      (select (preis_cent + round(preis_cent * 19 / 100.0))::text from public.produkt where produkt_id = 'strategie'),
      (select string_agg(gesamt_cent::text, ',') from public.bestellung where kontakt_email = 'gast1@klarwerk.example'))::rls_ergebnis;
    r := r || row(52, 'Gast', 'Gast-Bestellung hat kein Konto, Position angelegt', 'leer / 1',
      (select coalesce(b.profile_id::text, 'leer') || ' / ' || count(bp.*) from public.bestellung b
       left join public.bestellposition bp using (bestellung_id)
       where b.kontakt_email = 'gast1@klarwerk.example' group by b.profile_id))::rls_ergebnis;
    r := r || row(53, 'Gast', 'Inaktives Produkt bestellen', 'Fehler: Produkt nicht buchbar',
      pg_temp.als('anon', null, pg_temp.bestell('[{"id": "komplettpaket", "menge": 1}]', k)))::rls_ergebnis;
    r := r || row(54, 'Gast', 'Erfundenes Produkt bestellen', 'Fehler: Produkt nicht buchbar',
      pg_temp.als('anon', null, pg_temp.bestell('[{"id": "gratis", "menge": 1}]', k)))::rls_ergebnis;
    r := r || row(55, 'Gast', 'Bundle mit enthaltenem Paket', 'Fehler: Leistung doppelt',
      pg_temp.als('anon', null, pg_temp.bestell('[{"id": "startpaket", "menge": 1}, {"id": "strategie", "menge": 1}]', k)))::rls_ergebnis;
    r := r || row(56, 'Gast', 'Dasselbe Produkt zweimal', 'Fehler: Leistung doppelt',
      pg_temp.als('anon', null, pg_temp.bestell('[{"id": "strategie", "menge": 1}, {"id": "strategie", "menge": 1}]', k)))::rls_ergebnis;
    r := r || row(57, 'Gast', 'Head of AI mit 2 Monaten', 'Fehler: Menge ungültig',
      pg_temp.als('anon', null, pg_temp.bestell('[{"id": "head-of-ai", "menge": 2}]', k)))::rls_ergebnis;
    r := r || row(58, 'Gast', 'Paket mit Menge 2', 'Fehler: Menge ungültig',
      pg_temp.als('anon', null, pg_temp.bestell('[{"id": "strategie", "menge": 2}]', k)))::rls_ergebnis;
    r := r || row(59, 'Gast', 'Leerer Warenkorb', 'Fehler: Warenkorb ungültig',
      pg_temp.als('anon', null, pg_temp.bestell('[]', k)))::rls_ergebnis;
    r := r || row(60, 'Gast', '9 Artikel', 'Fehler: Warenkorb ungültig',
      pg_temp.als('anon', null, pg_temp.bestell((select jsonb_agg(jsonb_build_object('id', 'x' || i, 'menge', 1)) from generate_series(1, 9) i), k)))::rls_ergebnis;
    r := r || row(61, 'Gast', 'Menge als Text', 'Fehler: Warenkorb ungültig',
      pg_temp.als('anon', null, pg_temp.bestell('[{"id": "strategie", "menge": "1"}]', k)))::rls_ergebnis;
    r := r || row(62, 'Gast', 'E-Mail ohne @', 'Fehler: E-Mail ungültig',
      pg_temp.als('anon', null, pg_temp.bestell(s1, k || '{"email": "gast.klarwerk.example"}')))::rls_ergebnis;
    r := r || row(63, 'Gast', 'PLZ fehlt', 'Fehler: Angaben unvollständig',
      pg_temp.als('anon', null, pg_temp.bestell(s1, k - 'plz')))::rls_ergebnis;
    r := r || row(64, 'Gast', 'Land als Wort', 'Fehler: Land ungültig',
      pg_temp.als('anon', null, pg_temp.bestell(s1, k || '{"land": "Deutschland"}')))::rls_ergebnis;
    r := r || row(65, 'Gast', 'Firma mit 300 Zeichen', 'Fehler: Angaben zu lang',
      pg_temp.als('anon', null, pg_temp.bestell(s1, k || jsonb_build_object('firma', repeat('x', 300)))))::rls_ergebnis;
    r := r || row(66, 'Gast', 'Direkt in bestellung schreiben', 'verweigert',
      pg_temp.als('anon', null, format('with x as (insert into public.bestellung (kontakt_vorname, kontakt_nachname, kontakt_email, rechnung_firmenname, rechnung_strasse, rechnung_plz, rechnung_ort, rechnung_land, zwischensumme_cent, mwst_satz, mwst_cent, gesamt_cent) values (%L, %L, %L, %L, %L, %L, %L, %L, 0, 19, 0, 0) returning 1) select count(*) from x', 'A', 'B', 'a@klarwerk.example', 'C', 'D', '01234', 'E', 'DE')))::rls_ergebnis;
    r := r || row(67, 'Gast', 'Drei Bestellungen mit derselben E-Mail', '1 / 1 / 1',
      pg_temp.als('anon', null, pg_temp.bestell(s1, k || '{"email": "gast2@klarwerk.example"}')) || ' / ' ||
      pg_temp.als('anon', null, pg_temp.bestell(s1, k || '{"email": "gast2@klarwerk.example"}')) || ' / ' ||
      pg_temp.als('anon', null, pg_temp.bestell(s1, k || '{"email": "GAST2@klarwerk.example"}')))::rls_ergebnis;
    r := r || row(68, 'Gast', 'Vierte Bestellung derselben E-Mail in der Stunde', 'Fehler: Bestellgrenze erreicht',
      pg_temp.als('anon', null, pg_temp.bestell(s1, k || '{"email": "gast2@klarwerk.example"}')))::rls_ergebnis;
    r := r || row(69, 'Kunde', 'Gast-Bestellungen lesen', '0',
      pg_temp.als('authenticated', kunde, 'select count(*) from public.bestellung where profile_id is null'))::rls_ergebnis;

    -- Gast-Grenze: bis 30 Gast-Bestellungen in der letzten Stunde auffüllen
    select 30 - count(*) into n_fehlt from public.bestellung
    where profile_id is null and bestellt_am > now() - interval '1 hour';
    insert into public.bestellung (kontakt_vorname, kontakt_nachname, kontakt_email, rechnung_firmenname,
      rechnung_strasse, rechnung_plz, rechnung_ort, rechnung_land, zwischensumme_cent, mwst_satz, mwst_cent, gesamt_cent)
    select 'Füll', 'Test', 'fuell' || i || '@klarwerk.example', 'Testfirma', 'Teststraße 5', '01234', 'Teststadt', 'DE', 0, 19, 0, 0
    from generate_series(1, greatest(n_fehlt, 0)) i;
    r := r || row(70, 'Gast', '31. Gast-Bestellung in der Stunde', 'Fehler: Bestellgrenze erreicht',
      pg_temp.als('anon', null, pg_temp.bestell(s1, k || '{"email": "gast3@klarwerk.example"}')))::rls_ergebnis;

    -- Kunde bestellt über die Funktion (Gast-Grenze gilt für ihn nicht)
    r := r || row(71, 'Kunde', 'Bestellen trotz voller Gast-Grenze', '1',
      pg_temp.als('authenticated', kunde, pg_temp.bestell('[{"id": "head-of-ai", "menge": 3}]', k || '{"email": "falsch@klarwerk.example"}')))::rls_ergebnis;
    r := r || row(72, 'Kunde', 'Bestellung hängt am eigenen Konto, E-Mail aus dem Profil', 'ja / ja',
      (select case when b.profile_id = kunde then 'ja' else 'nein' end || ' / ' ||
              case when b.kontakt_email = (select lower(p.email) from public.profiles p where p.id = kunde) then 'ja' else 'nein' end
       from public.bestellung b join public.bestellposition bp using (bestellung_id)
       where bp.produkt_id = 'head-of-ai' and b.profile_id is not distinct from kunde
       order by b.bestellung_id desc limit 1))::rls_ergebnis;

    -- Gesamtgrenze: bis 100 Bestellungen in der letzten Stunde auffüllen
    select 100 - count(*) into n_fehlt from public.bestellung
    where bestellt_am > now() - interval '1 hour';
    insert into public.bestellung (kontakt_vorname, kontakt_nachname, kontakt_email, rechnung_firmenname,
      rechnung_strasse, rechnung_plz, rechnung_ort, rechnung_land, zwischensumme_cent, mwst_satz, mwst_cent, gesamt_cent)
    select 'Füll', 'Test', 'gesamt' || i || '@klarwerk.example', 'Testfirma', 'Teststraße 5', '01234', 'Teststadt', 'DE', 0, 19, 0, 0
    from generate_series(1, greatest(n_fehlt, 0)) i;
    r := r || row(73, 'Kunde', '101. Bestellung in der Stunde (alle zusammen)', 'Fehler: Bestellgrenze erreicht',
      pg_temp.als('authenticated', kunde, pg_temp.bestell('[{"id": "governance", "menge": 1}]', k)))::rls_ergebnis;

    -- Admin (dasselbe Testkonto mit rolle = admin)
    select count(*) into n_best from public.bestellung;
    update public.profiles set rolle = 'admin' where id = kunde;
    r := r || row(30, 'Admin', 'Alle Produkte lesen (auch inaktive)', n_prod::text,
      pg_temp.als('authenticated', kunde, 'select count(*) from public.produkt'))::rls_ergebnis;
    r := r || row(31, 'Admin', 'Alle Profile lesen', n_prof::text,
      pg_temp.als('authenticated', kunde, 'select count(*) from public.profiles'))::rls_ergebnis;
    r := r || row(32, 'Admin', 'Alle Bestellungen lesen', n_best::text,
      pg_temp.als('authenticated', kunde, 'select count(*) from public.bestellung'))::rls_ergebnis;
    r := r || row(33, 'Admin', 'Preis ändern', '1',
      pg_temp.als('authenticated', kunde, 'with x as (update public.produkt set preis_cent = preis_cent + 100 where produkt_id = ''strategie'' returning 1) select count(*) from x'))::rls_ergebnis;
    r := r || row(34, 'Admin', 'Rolle ändern (nur im SQL Editor)', 'verweigert',
      pg_temp.als('authenticated', kunde, format('with x as (update public.profiles set rolle = %L where id = %L returning 1) select count(*) from x', 'admin', fremd)))::rls_ergebnis;
    r := r || row(35, 'Admin', 'Fremdes Profil ändern', '0',
      pg_temp.als('authenticated', kunde, format('with x as (update public.profiles set vorname = %L where id = %L returning 1) select count(*) from x', 'X', fremd)))::rls_ergebnis;
    r := r || row(36, 'Admin', 'Bundle mit Bundle füllen', 'Fehler: bundle_inhalt: startpaket ist kein Paket',
      pg_temp.als('authenticated', kunde, 'with x as (insert into public.bundle_inhalt values (''komplettpaket'', ''startpaket'') returning 1) select count(*) from x'))::rls_ergebnis;

    -- Registrierung (Trigger)
    insert into auth.users (id, email, aud, role, raw_user_meta_data)
    values (mit_name, 'name@klarwerk.example', 'authenticated', 'authenticated',
            jsonb_build_object('vorname', '  Jana  ', 'nachname', ''));
    r := r || row(40, 'Registrierung', 'Vorname mit Leerzeichen, Nachname leer', 'Jana / NULL',
      (select coalesce(vorname, 'NULL') || ' / ' || coalesce(nachname, 'NULL') from public.profiles where id = mit_name))::rls_ergebnis;
    insert into auth.users (id, email, aud, role, raw_user_meta_data)
    values (lang_name, 'lang@klarwerk.example', 'authenticated', 'authenticated',
            jsonb_build_object('vorname', repeat('x', 300)));
    r := r || row(41, 'Registrierung', 'Vorname mit 300 Zeichen wird gekürzt', '200',
      (select char_length(vorname)::text from public.profiles where id = lang_name))::rls_ergebnis;
    r := r || row(42, 'Registrierung', 'Neue Person bekommt die Rolle kunde', 'kunde',
      (select rolle from public.profiles where id = lang_name))::rls_ergebnis;

    -- Alles zurücknehmen
    raise exception 'rls_test_ende';
  exception when others then
    if sqlerrm <> 'rls_test_ende' then
      r := r || row(99, '–', 'Abbruch: ' || sqlerrm, '–', 'Fehler')::rls_ergebnis;
    end if;
  end;

  perform set_config('request.jwt.claims', '', true);
  insert into rls_ergebnis select * from unnest(r);
end;
$$;

select nr, rolle, versuch, erwartet, ergebnis,
       case when ergebnis = erwartet then 'ja' else 'NEIN' end as ok
from rls_ergebnis
order by nr;
