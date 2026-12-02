-- =====================================================================
-- Klarwerk AI – Datenbankschema für Supabase
-- Quelle: docs/datenmodell.md (Stand 02.12.2026). Alles ist erfunden.
-- Ausführen im Supabase SQL Editor. Das Skript darf mehrfach laufen:
-- Tabellen nur wenn nicht vorhanden, Prüfregeln, Funktionen, Trigger,
-- Policies und Rechte werden jedes Mal neu gesetzt. Daten in den
-- Tabellen werden nicht gelöscht oder verändert.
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
  profile_id           uuid        not null references public.profiles (id) on delete restrict,
  bestellt_am          timestamptz not null default now(),
  status               text        not null default 'eingegangen',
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

-- Indizes auf Fremdschlüsseln (schnellere Verknüpfungen und Policies)
create index if not exists profiles_firma_id_idx        on public.profiles (firma_id);
create index if not exists bundle_inhalt_paket_id_idx   on public.bundle_inhalt (paket_id);
create index if not exists bestellung_profile_id_idx    on public.bestellung (profile_id);
create index if not exists bestellposition_produkt_idx  on public.bestellposition (produkt_id);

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

alter table public.bestellposition drop constraint if exists bestellposition_produkt_einmal;
alter table public.bestellposition add  constraint bestellposition_produkt_einmal unique (bestellung_id, produkt_id);
alter table public.bestellposition drop constraint if exists bestellposition_werte;
alter table public.bestellposition add  constraint bestellposition_werte check (
  position_nr >= 1
  and menge >= 1
  and einzelpreis_cent >= 0
  and (laufzeit_wochen is null or laufzeit_wochen > 0)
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

-- ---------------------------------------------------------------------
-- 7. Rechte (grant): erst alles entziehen, dann gezielt vergeben.
--    Supabase gibt anon und authenticated sonst standardmäßig alle Rechte.
--    Ohne grant hilft keine Policy, ohne Policy hilft kein grant.
-- ---------------------------------------------------------------------

revoke all on public.firma, public.profiles, public.produkt, public.bundle_inhalt,
              public.bestellung, public.bestellposition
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

-- ---------------------------------------------------------------------
-- 8. Policies
--    Zuerst ALLE Policies der sechs Tabellen löschen, auch solche, die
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
      and tablename in ('firma', 'profiles', 'produkt', 'bundle_inhalt', 'bestellung', 'bestellposition')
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

commit;

-- ---------------------------------------------------------------------
-- Nur im SQL Editor, nicht Teil des Skripts (Beispiel, Kennung anpassen):
--   update public.profiles set rolle = 'admin'
--   where email = 'admin@klarwerk.example';
-- ---------------------------------------------------------------------
