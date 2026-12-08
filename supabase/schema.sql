-- =====================================================================
-- Klarwerk AI – Datenbankschema für Supabase
-- Quelle: docs/datenmodell.md (Stand 07.12.2026). Alles ist erfunden.
-- Ausführen im Supabase SQL Editor. Das Skript darf mehrfach laufen:
-- Tabellen nur wenn nicht vorhanden, Prüfregeln, Funktionen, Trigger,
-- Policies und Rechte werden jedes Mal neu gesetzt. Daten in den
-- Tabellen werden nicht gelöscht oder verändert (Ausnahme: fehlende
-- Kontaktangaben alter Bestellungen werden aus dem Profil ergänzt).
-- Abschnitt 10 (Löschfristen mit pg_cron) läuft nach dem commit für sich.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Tabellen (Spalten, Primär- und Fremdschlüssel)
-- ---------------------------------------------------------------------

create table if not exists public.firma (
  firma_id     integer generated always as identity primary key,
  name         text        not null,
  ust_id       text,
  angelegt_am  timestamptz not null default now()
);

create table if not exists public.profiles (
  id           uuid        primary key references auth.users (id) on delete cascade,
  firma_id     integer     references public.firma (firma_id) on delete restrict,
  vorname      text,
  nachname     text,
  email        text,
  funktion     text,
  strasse      text,
  plz          text,
  ort          text,
  land         text        not null default 'DE',
  rolle        text        not null default 'kunde',
  angelegt_am  timestamptz not null default now()
);

create table if not exists public.produkt (
  produkt_id       text    primary key,
  art              text    not null,
  kurzname         text    not null,
  name             text    not null,
  preis_cent       integer not null,
  laufzeit_wochen  integer,
  min_menge        integer not null default 1,
  aktiv            boolean not null default true
);

create table if not exists public.bundle_inhalt (
  bundle_id  text not null references public.produkt (produkt_id) on delete cascade,
  paket_id   text not null references public.produkt (produkt_id) on delete restrict,
  primary key (bundle_id, paket_id)
);

create table if not exists public.bestellung (
  bestellung_id        integer generated always as identity (start with 1001) primary key,
  profile_id           uuid        references public.profiles (id) on delete restrict,  -- leer bei Gästen
  bestellt_am          timestamptz not null default now(),
  status               text        not null default 'eingegangen',
  kontakt_vorname      text        not null,
  kontakt_nachname     text        not null,
  kontakt_email        text        not null,
  rechnung_firmenname  text        not null,
  rechnung_strasse     text        not null,
  rechnung_plz         text        not null,
  rechnung_ort         text        not null,
  rechnung_land        text        not null,
  zwischensumme_cent   integer     not null,
  mwst_satz            integer     not null,
  mwst_cent            integer     not null,
  gesamt_cent          integer     not null
);

create table if not exists public.bestellposition (
  bestellung_id     integer not null references public.bestellung (bestellung_id) on delete cascade,
  position_nr       integer not null,
  produkt_id        text    not null references public.produkt (produkt_id) on delete restrict,
  produktname       text    not null,
  menge             integer not null,
  einzelpreis_cent  integer not null,
  laufzeit_wochen   integer,
  primary key (bestellung_id, position_nr)
);

-- Statistik: ein Ereignis je Zeile, ohne Personenbezug (keine Namen,
-- E-Mail, IP-Adresse, Konto-ID, Eingaben oder Bestellnummer)
create table if not exists public.ereignis (
  ereignis_id  bigint      generated always as identity primary key,
  name         text        not null,
  pfad         text        not null,
  produkt_id   text        references public.produkt (produkt_id) on delete set null,
  besuch_id    uuid        not null,
  variante     text,
  erfasst_am   timestamptz not null default now()
);

-- Bestehende Tabelle ereignis um die Testvariante (A/B-Test) ergänzen
alter table public.ereignis add column if not exists variante text;

-- Bestehende Tabelle bestellung an die Gast-Bestellung anpassen
-- (bei neuen Datenbanken legt create table oben schon alles richtig an)
alter table public.bestellung alter column profile_id drop not null;
alter table public.bestellung add column if not exists kontakt_vorname  text;
alter table public.bestellung add column if not exists kontakt_nachname text;
alter table public.bestellung add column if not exists kontakt_email    text;
-- alte Bestellungen ohne Kontakt: Angaben aus dem Profil übernehmen
update public.bestellung b
set kontakt_vorname  = coalesce(b.kontakt_vorname,  nullif(btrim(p.vorname), ''),  'unbekannt'),
    kontakt_nachname = coalesce(b.kontakt_nachname, nullif(btrim(p.nachname), ''), 'unbekannt'),
    kontakt_email    = coalesce(b.kontakt_email,    lower(p.email),                'unbekannt@klarwerk.example')
from public.profiles p
where p.id = b.profile_id
  and (b.kontakt_vorname is null or b.kontakt_nachname is null or b.kontakt_email is null);
alter table public.bestellung alter column kontakt_vorname  set not null;
alter table public.bestellung alter column kontakt_nachname set not null;
alter table public.bestellung alter column kontakt_email    set not null;

-- Indizes auf Fremdschlüsseln (schnellere Verknüpfungen und Policies)
create index if not exists profiles_firma_id_idx        on public.profiles (firma_id);
create index if not exists bundle_inhalt_paket_id_idx   on public.bundle_inhalt (paket_id);
create index if not exists bestellung_profile_id_idx    on public.bestellung (profile_id);
create index if not exists bestellposition_produkt_idx  on public.bestellposition (produkt_id);
-- für die Bestellgrenzen und die Löschfrist
create index if not exists bestellung_email_zeit_idx    on public.bestellung (kontakt_email, bestellt_am);
create index if not exists bestellung_gast_zeit_idx     on public.bestellung (bestellt_am) where profile_id is null;
create index if not exists bestellung_zeit_idx          on public.bestellung (bestellt_am);
-- für Statistik, Grenzen und Löschfrist der Ereignisse
create index if not exists ereignis_produkt_idx         on public.ereignis (produkt_id);
create index if not exists ereignis_zeit_idx            on public.ereignis (erfasst_am);
create index if not exists ereignis_besuch_zeit_idx     on public.ereignis (besuch_id, erfasst_am);

-- ---------------------------------------------------------------------
-- 2. Prüfregeln (werden bei jedem Lauf neu angelegt, damit Änderungen
--    auch an bestehenden Tabellen ankommen)
-- ---------------------------------------------------------------------

alter table public.firma drop constraint if exists firma_ust_id_eindeutig;
alter table public.firma add  constraint firma_ust_id_eindeutig unique (ust_id);

alter table public.profiles drop constraint if exists profiles_land_iso;
alter table public.profiles add  constraint profiles_land_iso check (land ~ '^[A-Z]{2}$');
alter table public.profiles drop constraint if exists profiles_rolle_werte;
alter table public.profiles add  constraint profiles_rolle_werte check (rolle in ('kunde', 'admin'));
-- Längengrenzen für Felder, die Kunden selbst füllen (NULL ist erlaubt)
alter table public.profiles drop constraint if exists profiles_laengen;
alter table public.profiles add  constraint profiles_laengen check (
  char_length(vorname)  <= 200
  and char_length(nachname) <= 200
  and char_length(strasse)  <= 200
  and char_length(plz)      <= 20
  and char_length(ort)      <= 200
);

alter table public.produkt drop constraint if exists produkt_art_werte;
alter table public.produkt add  constraint produkt_art_werte check (art in ('paket', 'bundle', 'monatspaket'));
alter table public.produkt drop constraint if exists produkt_preis_positiv;
alter table public.produkt add  constraint produkt_preis_positiv check (preis_cent >= 0);
alter table public.produkt drop constraint if exists produkt_min_menge;
alter table public.produkt add  constraint produkt_min_menge check (min_menge >= 1);
-- Laufzeit leer genau beim Monatspaket, sonst größer als 0
alter table public.produkt drop constraint if exists produkt_laufzeit;
alter table public.produkt add  constraint produkt_laufzeit check (
  (art = 'monatspaket' and laufzeit_wochen is null)
  or (art <> 'monatspaket' and laufzeit_wochen > 0)
);

alter table public.bundle_inhalt drop constraint if exists bundle_inhalt_nicht_selbst;
alter table public.bundle_inhalt add  constraint bundle_inhalt_nicht_selbst check (bundle_id <> paket_id);

alter table public.bestellung drop constraint if exists bestellung_status_werte;
alter table public.bestellung add  constraint bestellung_status_werte check (
  status in ('eingegangen', 'bestaetigt', 'in_arbeit', 'abgeschlossen', 'storniert')
);
alter table public.bestellung drop constraint if exists bestellung_land_iso;
alter table public.bestellung add  constraint bestellung_land_iso check (rechnung_land ~ '^[A-Z]{2}$');
alter table public.bestellung drop constraint if exists bestellung_betraege;
alter table public.bestellung add  constraint bestellung_betraege check (
  zwischensumme_cent >= 0
  and mwst_satz between 0 and 100
  and mwst_cent >= 0
  and gesamt_cent = zwischensumme_cent + mwst_cent
);
-- Kontakt und Rechnungsadresse: nicht leer, Längengrenzen, E-Mail-Format
alter table public.bestellung drop constraint if exists bestellung_angaben;
alter table public.bestellung add  constraint bestellung_angaben check (
  char_length(kontakt_vorname)     between 1 and 200
  and char_length(kontakt_nachname)    between 1 and 200
  and char_length(kontakt_email)       between 3 and 254
  and kontakt_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  and char_length(rechnung_firmenname) between 1 and 200
  and char_length(rechnung_strasse)    between 1 and 200
  and char_length(rechnung_plz)        between 1 and 20
  and char_length(rechnung_ort)        between 1 and 200
);

alter table public.bestellposition drop constraint if exists bestellposition_produkt_einmal;
alter table public.bestellposition add  constraint bestellposition_produkt_einmal unique (bestellung_id, produkt_id);
alter table public.bestellposition drop constraint if exists bestellposition_werte;
alter table public.bestellposition add  constraint bestellposition_werte check (
  position_nr >= 1
  and menge >= 1
  and einzelpreis_cent >= 0
  and (laufzeit_wochen is null or laufzeit_wochen > 0)
);

-- ereignis: nur die sechs Ereignisse; Pfad nur aus URL-Zeichen (kein ?, #,
-- @ oder Leerzeichen), beginnt mit /, höchstens 200 Zeichen; Produkt nur
-- bei Produkt-Ereignissen (dort kann es leer werden, wenn das Produkt
-- gelöscht wird); Variante nur A, B oder leer
alter table public.ereignis drop constraint if exists ereignis_werte;
alter table public.ereignis add  constraint ereignis_werte check (
  name in ('page_view', 'view_item', 'add_to_cart', 'remove_from_cart', 'view_cart', 'purchase')
  and pfad ~ '^/[A-Za-z0-9._~/%-]{0,199}$'
  and (produkt_id is null or name in ('view_item', 'add_to_cart', 'remove_from_cart'))
  and (variante is null or variante in ('A', 'B'))
);

-- ---------------------------------------------------------------------
-- 3. Regeln über mehrere Tabellen (Trigger, weil check das nicht kann)
-- ---------------------------------------------------------------------

-- bundle_inhalt: bundle_id muss ein Bundle, paket_id ein Paket sein
create or replace function public.pruefe_bundle_inhalt()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select art from public.produkt where produkt_id = new.bundle_id) is distinct from 'bundle' then
    raise exception 'bundle_inhalt: % ist kein Bundle', new.bundle_id;
  end if;
  if (select art from public.produkt where produkt_id = new.paket_id) is distinct from 'paket' then
    raise exception 'bundle_inhalt: % ist kein Paket', new.paket_id;
  end if;
  return new;
end;
$$;

drop trigger if exists pruefe_bundle_inhalt on public.bundle_inhalt;
create trigger pruefe_bundle_inhalt
  before insert or update on public.bundle_inhalt
  for each row execute function public.pruefe_bundle_inhalt();

-- bestellposition: Head of AI mindestens min_menge Monate, Pakete und Bundles genau 1
create or replace function public.pruefe_bestellposition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  p_art        text;
  p_min_menge  integer;
begin
  select art, min_menge into p_art, p_min_menge
  from public.produkt where produkt_id = new.produkt_id;

  if p_art = 'monatspaket' and new.menge < p_min_menge then
    raise exception 'bestellposition: % braucht mindestens % Monate', new.produkt_id, p_min_menge;
  end if;
  if p_art in ('paket', 'bundle') and new.menge <> 1 then
    raise exception 'bestellposition: % hat immer die Menge 1', new.produkt_id;
  end if;
  return new;
end;
$$;

drop trigger if exists pruefe_bestellposition on public.bestellposition;
create trigger pruefe_bestellposition
  before insert or update on public.bestellposition
  for each row execute function public.pruefe_bestellposition();

-- ---------------------------------------------------------------------
-- 4. Admin-Prüfung
--    security definer: liest profiles ohne RLS, sonst würden sich die
--    Policies auf profiles im Kreis selbst aufrufen.
-- ---------------------------------------------------------------------

create or replace function public.ist_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and rolle = 'admin'
  );
$$;

revoke all on function public.ist_admin() from public, anon;
grant execute on function public.ist_admin() to authenticated;

-- ---------------------------------------------------------------------
-- 5. Profil beim Registrieren anlegen
--    Vor- und Nachname aus den Registrierungsangaben; fehlt einer oder
--    ist er leer, bleibt das Feld leer (NULL); längere Angaben werden auf
--    200 Zeichen gekürzt (Längenregel). Die Rolle wird hier nie
--    gelesen, sie ist immer 'kunde'. Der Trigger darf die Registrierung
--    nicht verhindern: Fehler werden nur als Warnung protokolliert.
-- ---------------------------------------------------------------------

create or replace function public.nach_registrierung()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    insert into public.profiles (id, email, vorname, nachname)
    values (
      new.id,
      new.email,
      left(nullif(btrim(new.raw_user_meta_data ->> 'vorname'), ''), 200),
      left(nullif(btrim(new.raw_user_meta_data ->> 'nachname'), ''), 200)
    )
    on conflict (id) do nothing;
  exception when others then
    raise warning 'nach_registrierung: Profil für % nicht angelegt: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.nach_registrierung() from public, anon, authenticated;

drop trigger if exists nach_registrierung on auth.users;
create trigger nach_registrierung
  after insert on auth.users
  for each row execute function public.nach_registrierung();

-- ---------------------------------------------------------------------
-- 6. Row Level Security auf allen Tabellen
-- ---------------------------------------------------------------------

alter table public.firma            enable row level security;
alter table public.profiles         enable row level security;
alter table public.produkt          enable row level security;
alter table public.bundle_inhalt    enable row level security;
alter table public.bestellung       enable row level security;
alter table public.bestellposition  enable row level security;
alter table public.ereignis         enable row level security;

-- ---------------------------------------------------------------------
-- 7. Rechte (grant): erst alles entziehen, dann gezielt vergeben.
--    Supabase gibt anon und authenticated sonst standardmäßig alle Rechte.
--    Ohne grant hilft keine Policy, ohne Policy hilft kein grant.
-- ---------------------------------------------------------------------

revoke all on public.firma, public.profiles, public.produkt, public.bundle_inhalt,
              public.bestellung, public.bestellposition, public.ereignis
  from anon, authenticated;

-- Besucher und Angemeldete: Produkte und Bundle-Inhalte lesen
grant select on public.produkt, public.bundle_inhalt to anon, authenticated;
-- Admin pflegt Produkte (die Policies lassen nur den Admin durch)
grant insert, update, delete on public.produkt, public.bundle_inhalt to authenticated;

-- Angemeldete: eigenes Profil lesen, nur Name und Adresse ändern
-- (rolle, firma_id, email, funktion sind über die API nicht änderbar)
grant select on public.profiles to authenticated;
grant update (vorname, nachname, strasse, plz, ort, land) on public.profiles to authenticated;

-- Angemeldete: eigene Firma und Bestellungen lesen, Admin alles
grant select on public.firma, public.bestellung, public.bestellposition to authenticated;
-- Niemand schreibt direkt in bestellung oder bestellposition: angelegt wird
-- nur über die Funktion bestellung_anlegen (Abschnitt 9).

-- ereignis: Admin liest und löscht (die Policies lassen nur den Admin
-- durch). Eingetragen wird nur über ereignis_erfassen (Abschnitt 11).
grant select, delete on public.ereignis to authenticated;

-- ---------------------------------------------------------------------
-- 8. Policies
--    Zuerst ALLE Policies der sieben Tabellen löschen, auch solche, die
--    jemand im Dashboard angelegt hat. Policies wirken zusammen (eine
--    erlaubende genügt), deshalb gilt danach nur, was hier steht.
--    (select …) um auth.uid() und ist_admin(): wird je Abfrage nur
--    einmal berechnet statt je Zeile.
-- ---------------------------------------------------------------------

do $$
declare
  r record;
begin
  for r in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('firma', 'profiles', 'produkt', 'bundle_inhalt', 'bestellung', 'bestellposition', 'ereignis')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end;
$$;

-- produkt
create policy produkt_lesen_besucher on public.produkt
  for select to anon
  using (aktiv);
create policy produkt_lesen_angemeldet on public.produkt
  for select to authenticated
  using (aktiv or (select public.ist_admin()));
create policy produkt_anlegen_admin on public.produkt
  for insert to authenticated
  with check ((select public.ist_admin()));
create policy produkt_aendern_admin on public.produkt
  for update to authenticated
  using ((select public.ist_admin()))
  with check ((select public.ist_admin()));
create policy produkt_loeschen_admin on public.produkt
  for delete to authenticated
  using ((select public.ist_admin()));

-- bundle_inhalt: Inhalt aktiver Bundles für alle, alles für den Admin

create policy bundle_inhalt_lesen_besucher on public.bundle_inhalt
  for select to anon
  using (exists (
    select 1 from public.produkt p
    where p.produkt_id = bundle_inhalt.bundle_id and p.aktiv
  ));
create policy bundle_inhalt_lesen_angemeldet on public.bundle_inhalt
  for select to authenticated
  using (
    exists (
      select 1 from public.produkt p
      where p.produkt_id = bundle_inhalt.bundle_id and p.aktiv
    )
    or (select public.ist_admin())
  );
create policy bundle_inhalt_anlegen_admin on public.bundle_inhalt
  for insert to authenticated
  with check ((select public.ist_admin()));
create policy bundle_inhalt_aendern_admin on public.bundle_inhalt
  for update to authenticated
  using ((select public.ist_admin()))
  with check ((select public.ist_admin()));
create policy bundle_inhalt_loeschen_admin on public.bundle_inhalt
  for delete to authenticated
  using ((select public.ist_admin()));

-- profiles: eigenes lesen und ändern, Admin liest alle

create policy profiles_lesen on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.ist_admin()));
create policy profiles_aendern_selbst on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- firma: eigene Firma lesen, Admin liest alle

create policy firma_lesen on public.firma
  for select to authenticated
  using (
    firma_id = (select p.firma_id from public.profiles p where p.id = (select auth.uid()))
    or (select public.ist_admin())
  );

-- bestellung: eigene lesen, Admin liest alle

create policy bestellung_lesen on public.bestellung
  for select to authenticated
  using (profile_id = (select auth.uid()) or (select public.ist_admin()));

-- bestellposition: Positionen eigener Bestellungen lesen, Admin liest alle

create policy bestellposition_lesen on public.bestellposition
  for select to authenticated
  using (
    exists (
      select 1 from public.bestellung b
      where b.bestellung_id = bestellposition.bestellung_id
        and b.profile_id = (select auth.uid())
    )
    or (select public.ist_admin())
  );

-- ereignis: nur der Admin liest und löscht

create policy ereignis_lesen_admin on public.ereignis
  for select to authenticated
  using ((select public.ist_admin()));
create policy ereignis_loeschen_admin on public.ereignis
  for delete to authenticated
  using ((select public.ist_admin()));

-- ---------------------------------------------------------------------
-- 9. Bestellen (auch als Gast): bestellung_anlegen(artikel, kontakt)
--    Einziger Weg, eine Bestellung anzulegen. Aufruf aus der Website:
--      db.rpc('bestellung_anlegen', {
--        artikel: [{ id: 'strategie', menge: 1 }, { id: 'head-of-ai', menge: 3 }],
--        kontakt: { vorname, nachname, email, firma, strasse, plz, ort, land } })
--    security definer: schreibt an RLS vorbei, deshalb prüft die Funktion
--    selbst alles. Preise, Namen, Laufzeiten, MwSt. und Summen kommen nur
--    aus der Datenbank; mitgeschickte Preise werden nie gelesen.
--    Angemeldete: profile_id = eigene Kennung, Name und E-Mail aus dem
--    Profil. Gäste: profile_id bleibt leer.
--    Grenzen: 1 bis 8 Artikel, je E-Mail 3 Bestellungen pro Stunde,
--    Gäste zusammen 30 Bestellungen pro Stunde, alle zusammen 100 pro
--    Stunde (gegen viele neu angelegte Konten).
--    Rückgabe: nur die neue Bestellnummer.
--    Fehler: kurze Meldungen ohne Daten anderer Bestellungen.
-- ---------------------------------------------------------------------

create or replace function public.bestellung_anlegen(artikel jsonb, kontakt jsonb)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_mwst_satz  constant integer := 19;
  v_uid        uuid := (select auth.uid());
  v_anzahl     integer;
  v_vorname    text;
  v_nachname   text;
  v_email      text;
  v_firma      text;
  v_strasse    text;
  v_plz        text;
  v_ort        text;
  v_land       text;
  v_summe      bigint;
  v_mwst       bigint;
  v_id         integer;
begin
  -- 1. Warenkorb: Liste mit 1 bis 8 Artikeln, je Kennung (Text) und Menge (1 bis 99)
  if artikel is null or jsonb_typeof(artikel) <> 'array' then
    raise exception 'Warenkorb ungültig';
  end if;
  v_anzahl := jsonb_array_length(artikel);
  if v_anzahl < 1 or v_anzahl > 8 then
    raise exception 'Warenkorb ungültig';
  end if;
  if exists (
    select 1 from jsonb_array_elements(artikel) e
    where jsonb_typeof(e) <> 'object'
       or jsonb_typeof(e -> 'id') is distinct from 'string'
       or jsonb_typeof(e -> 'menge') is distinct from 'number'
       or (e ->> 'menge') !~ '^[0-9]{1,2}$'
  ) then
    raise exception 'Warenkorb ungültig';
  end if;

  -- 2. jede Kennung höchstens einmal
  if (select count(distinct e ->> 'id') from jsonb_array_elements(artikel) e) <> v_anzahl then
    raise exception 'Leistung doppelt';
  end if;

  -- 3. nur vorhandene, aktive Produkte (RLS greift hier nicht, deshalb selbst prüfen)
  if exists (
    select 1
    from jsonb_array_elements(artikel) e
    left join public.produkt p on p.produkt_id = e ->> 'id'
    where p.produkt_id is null or not p.aktiv
  ) then
    raise exception 'Produkt nicht buchbar';
  end if;

  -- 4. Menge: Head of AI min_menge bis 99 Monate, Pakete und Bundles genau 1
  if exists (
    select 1
    from jsonb_array_elements(artikel) e
    join public.produkt p on p.produkt_id = e ->> 'id'
    where (p.art = 'monatspaket' and (e ->> 'menge')::integer not between p.min_menge and 99)
       or (p.art <> 'monatspaket' and (e ->> 'menge')::integer <> 1)
  ) then
    raise exception 'Menge ungültig';
  end if;

  -- 5. keine Leistung doppelt: Bundles in ihre Pakete auflösen, jedes Paket höchstens einmal
  if exists (
    select 1
    from (
      select coalesce(bi.paket_id, p.produkt_id) as leistung
      from jsonb_array_elements(artikel) e
      join public.produkt p on p.produkt_id = e ->> 'id'
      left join public.bundle_inhalt bi on bi.bundle_id = p.produkt_id
    ) x
    group by x.leistung
    having count(*) > 1
  ) then
    raise exception 'Leistung doppelt';
  end if;

  -- 6. Kontakt und Rechnungsadresse
  if kontakt is null or jsonb_typeof(kontakt) <> 'object' then
    raise exception 'Angaben unvollständig';
  end if;
  v_vorname  := nullif(btrim(kontakt ->> 'vorname'), '');
  v_nachname := nullif(btrim(kontakt ->> 'nachname'), '');
  v_email    := nullif(lower(btrim(kontakt ->> 'email')), '');
  v_firma    := nullif(btrim(kontakt ->> 'firma'), '');
  v_strasse  := nullif(btrim(kontakt ->> 'strasse'), '');
  v_plz      := nullif(btrim(kontakt ->> 'plz'), '');
  v_ort      := nullif(btrim(kontakt ->> 'ort'), '');
  v_land     := upper(btrim(kontakt ->> 'land'));

  -- Angemeldet: Name und E-Mail aus dem eigenen Profil (Eingaben nur, wo das Profil leer ist)
  if v_uid is not null then
    select coalesce(nullif(btrim(p.vorname), ''), v_vorname),
           coalesce(nullif(btrim(p.nachname), ''), v_nachname),
           coalesce(nullif(lower(btrim(p.email)), ''), v_email)
      into v_vorname, v_nachname, v_email
    from public.profiles p
    where p.id = v_uid;
    if not found then
      raise exception 'Profil fehlt';
    end if;
  end if;

  if v_vorname is null or v_nachname is null or v_email is null or v_firma is null
     or v_strasse is null or v_plz is null or v_ort is null or v_land is null then
    raise exception 'Angaben unvollständig';
  end if;
  if char_length(v_vorname) > 200 or char_length(v_nachname) > 200 or char_length(v_firma) > 200
     or char_length(v_strasse) > 200 or char_length(v_plz) > 20 or char_length(v_ort) > 200 then
    raise exception 'Angaben zu lang';
  end if;
  if char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'E-Mail ungültig';
  end if;
  if v_land !~ '^[A-Z]{2}$' then
    raise exception 'Land ungültig';
  end if;

  -- 7. Bestellgrenzen. Die Sperre reiht gleichzeitige Aufrufe hintereinander,
  --    damit niemand die Grenze durch viele parallele Aufrufe überspringt.
  perform pg_advisory_xact_lock(hashtext('klarwerk.bestellung_anlegen'));
  if (select count(*) from public.bestellung b
      where b.kontakt_email = v_email and b.bestellt_am > now() - interval '1 hour') >= 3 then
    raise exception 'Bestellgrenze erreicht';
  end if;
  if v_uid is null and (select count(*) from public.bestellung b
      where b.profile_id is null and b.bestellt_am > now() - interval '1 hour') >= 30 then
    raise exception 'Bestellgrenze erreicht';
  end if;
  if (select count(*) from public.bestellung b
      where b.bestellt_am > now() - interval '1 hour') >= 100 then
    raise exception 'Bestellgrenze erreicht';
  end if;

  -- 8. Beträge nur aus der Datenbank; MwSt. in Cent kaufmännisch gerundet
  select sum(p.preis_cent::bigint * (e ->> 'menge')::integer)
    into v_summe
  from jsonb_array_elements(artikel) e
  join public.produkt p on p.produkt_id = e ->> 'id';
  v_mwst := round(v_summe * c_mwst_satz / 100.0);
  if v_summe + v_mwst > 2147483647 then
    raise exception 'Betrag zu hoch';
  end if;

  -- 9. Bestellung und Positionen anlegen
  insert into public.bestellung (
    profile_id, kontakt_vorname, kontakt_nachname, kontakt_email,
    rechnung_firmenname, rechnung_strasse, rechnung_plz, rechnung_ort, rechnung_land,
    zwischensumme_cent, mwst_satz, mwst_cent, gesamt_cent
  ) values (
    v_uid, v_vorname, v_nachname, v_email,
    v_firma, v_strasse, v_plz, v_ort, v_land,
    v_summe, c_mwst_satz, v_mwst, v_summe + v_mwst
  )
  returning bestellung_id into v_id;

  insert into public.bestellposition (
    bestellung_id, position_nr, produkt_id, produktname, menge, einzelpreis_cent, laufzeit_wochen
  )
  select v_id, e.nr::integer, p.produkt_id, p.name, (e.x ->> 'menge')::integer, p.preis_cent, p.laufzeit_wochen
  from jsonb_array_elements(artikel) with ordinality as e (x, nr)
  join public.produkt p on p.produkt_id = e.x ->> 'id';

  return v_id;
end;
$$;

-- Supabase gibt neuen Funktionen sonst automatisch Rechte: erst alles entziehen
revoke all on function public.bestellung_anlegen(jsonb, jsonb) from public, anon, authenticated;
-- Abgeschaltet seit 08.12.2026 (docs/datenmodell.md, „Bestellen“): Der Shop ist öffentlich erreichbar,
-- Impressum und Datenschutz sind Platzhalter. Deshalb bekommt niemand das Recht zum Bestellen.
-- Wieder einschalten (und BESTELLEN_AKTIV in website/js/app.js auf true setzen):
-- grant execute on function public.bestellung_anlegen(jsonb, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 11. Statistik: ereignis_erfassen(name, pfad, produkt_id, besuch_id, variante)
--     Einziger Weg, ein Ereignis einzutragen. Die Website ruft sie nur nach
--     „Annehmen“ im Banner auf:
--       db.rpc('ereignis_erfassen', { name: 'view_item',
--         pfad: location.pathname, produkt_id: 'strategie', besuch_id,
--         variante: 'B' })
--     variante (A/B-Test) ist optional: fehlt sie oder ist sie nicht A
--     oder B, wird sie leer gespeichert, das Ereignis zählt trotzdem.
--     Ältere Aufrufe mit vier Werten funktionieren weiter.
--     security definer: schreibt an RLS vorbei, deshalb prüft die Funktion
--     selbst alles. Ungültiges wird still verworfen (keine Fehlermeldung,
--     die einem Angreifer etwas verrät).
--     Admins werden nicht gezählt. Grenzen: 200 Ereignisse je Besuch und
--     Stunde, 10.000 je Stunde insgesamt. Ohne Sperre wie bei den
--     Bestellungen: Gleichzeitige Aufrufe können die Grenze um wenige
--     Ereignisse überschreiten; das ist hier unkritisch und hält jeden
--     Seitenaufruf schnell.
--     Rückgabe: nichts.
-- ---------------------------------------------------------------------

-- Alte Fassung mit vier Werten entfernen, sonst gäbe es zwei Funktionen
-- gleichen Namens und Aufrufe mit vier Werten wären mehrdeutig
drop function if exists public.ereignis_erfassen(text, text, text, uuid);

create or replace function public.ereignis_erfassen(name text, pfad text, produkt_id text, besuch_id uuid, variante text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  -- 1. Werte prüfen (dieselben Regeln wie die Prüfregel ereignis_werte)
  if ereignis_erfassen.name is null
     or ereignis_erfassen.name not in ('page_view', 'view_item', 'add_to_cart', 'remove_from_cart', 'view_cart', 'purchase') then
    return;
  end if;
  if ereignis_erfassen.pfad is null or ereignis_erfassen.pfad !~ '^/[A-Za-z0-9._~/%-]{0,199}$' then
    return;
  end if;
  if ereignis_erfassen.besuch_id is null then
    return;
  end if;

  -- 2. Produkt: Pflicht bei Produkt-Ereignissen und muss existieren, sonst leer
  if ereignis_erfassen.name in ('view_item', 'add_to_cart', 'remove_from_cart') then
    if ereignis_erfassen.produkt_id is null or not exists (
      select 1 from public.produkt p where p.produkt_id = ereignis_erfassen.produkt_id
    ) then
      return;
    end if;
  elsif ereignis_erfassen.produkt_id is not null then
    return;
  end if;

  -- 3. Admins werden nicht gezählt
  if (select public.ist_admin()) then
    return;
  end if;

  -- 4. Grenzen gegen Fluten der Tabelle
  if (select count(*) from public.ereignis e
      where e.besuch_id = ereignis_erfassen.besuch_id
        and e.erfasst_am > now() - interval '1 hour') >= 200 then
    return;
  end if;
  if (select count(*) from public.ereignis e
      where e.erfasst_am > now() - interval '1 hour') >= 10000 then
    return;
  end if;

  -- 5. Eintragen; die Zeit setzt die Datenbank, ungültige Variante wird leer
  insert into public.ereignis (name, pfad, produkt_id, besuch_id, variante)
  values (ereignis_erfassen.name, ereignis_erfassen.pfad, ereignis_erfassen.produkt_id, ereignis_erfassen.besuch_id,
          case when ereignis_erfassen.variante in ('A', 'B') then ereignis_erfassen.variante end);
end;
$$;

revoke all on function public.ereignis_erfassen(text, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.ereignis_erfassen(text, text, text, uuid, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 12. Statistik auswerten: statistik(tage), nur für Admins
--     Aufruf aus admin.js: db.rpc('statistik', { tage: 7 })
--     security definer: liest ereignis selbst, prüft deshalb zuerst die
--     Admin-Rolle. Gezählt wird je Besuch (besuch_id): Eine Stufe zählt die
--     Besuche, in denen das Ereignis mindestens einmal vorkam. Je Produkt:
--     Anzahl Ereignisse. Je Variante (A/B-Test): Besuche, Warenkorb und
--     Bestellung. Rückgabe als JSON (siehe docs/datenmodell.md).
-- ---------------------------------------------------------------------

create or replace function public.statistik(tage integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ab     timestamptz;
  v_wert   jsonb;
begin
  if not (select public.ist_admin()) then
    raise exception 'Kein Zugriff';
  end if;
  if tage is null or tage not between 1 and 30 then
    raise exception 'Zeitraum ungültig';
  end if;
  v_ab := now() - make_interval(days => tage);

  with e as (
    select x.name, x.produkt_id, x.besuch_id, x.variante, x.erfasst_am
    from public.ereignis x
    where x.erfasst_am >= v_ab
  ),
  b as (
    select e.besuch_id,
           bool_or(e.name = 'view_item')   as produkt,
           bool_or(e.name = 'add_to_cart') as korb,
           bool_or(e.name = 'view_cart')   as korb_ansicht,
           bool_or(e.name = 'purchase')    as kauf,
           -- A/B-Test: ein Besuch zählt zur Variante seines ersten Ereignisses mit Variante
           (array_agg(e.variante order by e.erfasst_am, e.name) filter (where e.variante is not null))[1] as variante
    from e
    group by e.besuch_id
  ),
  je_produkt as (
    select e.produkt_id,
           count(*) filter (where e.name = 'view_item')        as aufrufe,
           count(*) filter (where e.name = 'add_to_cart')      as hinzugefuegt,
           count(*) filter (where e.name = 'remove_from_cart') as entfernt
    from e
    where e.produkt_id is not null
    group by e.produkt_id
  )
  select jsonb_build_object(
    'tage',                      tage,
    'besuche',                   (select count(*) from b),
    'produkt',                   (select count(*) from b where b.produkt),
    'warenkorb',                 (select count(*) from b where b.korb),
    'warenkorb_angesehen',       (select count(*) from b where b.korb_ansicht),
    'warenkorb_ohne_bestellung', (select count(*) from b where b.korb_ansicht and not b.kauf),
    'bestellung',                (select count(*) from b where b.kauf),
    'produkte', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'produkt_id',   p.produkt_id,
               'kurzname',     p.kurzname,
               'art',          p.art,
               'aufrufe',      coalesce(j.aufrufe, 0),
               'hinzugefuegt', coalesce(j.hinzugefuegt, 0),
               'entfernt',     coalesce(j.entfernt, 0))
             order by coalesce(j.aufrufe, 0) desc, coalesce(j.hinzugefuegt, 0) desc, p.produkt_id), '[]'::jsonb)
      from public.produkt p
      left join je_produkt j on j.produkt_id = p.produkt_id
    ),
    'je_variante', (
      select jsonb_object_agg(v.variante, jsonb_build_object(
               'besuche',    (select count(*) from b where b.variante = v.variante),
               'warenkorb',  (select count(*) from b where b.variante = v.variante and b.korb),
               'bestellung', (select count(*) from b where b.variante = v.variante and b.kauf)))
      from (values ('A'), ('B')) as v(variante)
    )
  )
  into v_wert;

  return v_wert;
end;
$$;

revoke all on function public.statistik(integer) from public, anon, authenticated;
grant execute on function public.statistik(integer) to authenticated;

commit;

-- Data API (PostgREST) neu einlesen lassen, damit neue Funktionen und
-- Spalten sofort über die Website erreichbar sind
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- 10. Löschfristen (pg_cron): Gast-Bestellungen täglich 03:17 UTC,
--     Ereignisse der Statistik täglich 03:27 UTC, jeweils nach 30 Tagen
--     Läuft nach dem commit für sich: Klappt die Erweiterung nicht, bleibt
--     der Rest gespeichert. Dann im Dashboard unter Integrations → Cron
--     die Erweiterung einschalten und nur diesen Abschnitt erneut ausführen.
--     cron.schedule mit demselben Namen ersetzt den Auftrag (mehrfach ausführbar).
--     Die Positionen werden mitgelöscht (on delete cascade).
-- ---------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'klarwerk-gast-bestellungen-loeschen',
  '17 3 * * *',
  $job$delete from public.bestellung where profile_id is null and bestellt_am < now() - interval '30 days'$job$
);

select cron.schedule(
  'klarwerk-ereignisse-loeschen',
  '27 3 * * *',
  $job$delete from public.ereignis where erfasst_am < now() - interval '30 days'$job$
);

-- ---------------------------------------------------------------------
-- Nur im SQL Editor, nicht Teil des Skripts (Beispiel, Kennung anpassen):
--   update public.profiles set rolle = 'admin'
--   where email = 'admin@klarwerk.example';
-- Geplante Aufträge und letzte Läufe ansehen:
--   select jobname, schedule, active from cron.job;
--   select status, start_time from cron.job_run_details order by start_time desc limit 5;
-- ---------------------------------------------------------------------
