-- =====================================================================
-- Klarwerk AI – Mini-CMS im Admin-Bereich: FAQ und Aktionsbanner (Tag 56)
-- Im Supabase-Dashboard: SQL Editor → New query → diesen Inhalt einfügen → Run.
-- Mehrfach ausführbar. Voraussetzung: schema.sql ist ausgeführt (Funktion
-- ist_admin). Datenmodell: docs/datenmodell.md, Abschnitte „faq“ und
-- „aktionsbanner“.
--
-- Muster wie bei produkt in schema.sql: Besucher und Angemeldete lesen nur
-- veröffentlichte Zeilen, der Admin pflegt alles (Policies lassen nur ihn
-- durch anlegen/ändern/löschen).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------

create table if not exists public.faq (
  faq_id          bigint generated always as identity primary key,
  frage           text not null check (char_length(frage) <= 200),
  antwort         text not null check (char_length(antwort) > 0),
  reihenfolge     integer not null default 0,
  ist_kondition   boolean not null default false,
  status          text not null default 'entwurf' check (status in ('entwurf', 'veroeffentlicht')),
  angelegt_am     timestamptz not null default now(),
  geaendert_am    timestamptz not null default now()
);

create table if not exists public.aktionsbanner (
  banner_id     bigint generated always as identity primary key,
  text          text not null check (char_length(text) <= 200),
  -- relativer Pfad wie auf der Startseite verlinkt (ohne führendes „/“, sonst landet der Link auf
  -- GitHub Pages am Domain-Root statt im Unterordner /klarwerk-ai-shop/, siehe website/404.html)
  link          text check (link is null or (left(link, 1) <> '/' and link !~ '^[a-z][a-z0-9+.-]*:' and char_length(link) <= 200)),
  sichtbar_von  timestamptz not null,
  sichtbar_bis  timestamptz not null check (sichtbar_bis > sichtbar_von),
  status        text not null default 'entwurf' check (status in ('entwurf', 'veroeffentlicht')),
  angelegt_am   timestamptz not null default now()
);

-- Korrektur (falls die Tabelle schon mit der alten Regel angelegt wurde: Link mit führendem „/“ verlangt):
-- erst den alten Namen entfernen, falls vorhanden, dann die korrigierte Regel setzen.
alter table public.aktionsbanner drop constraint if exists aktionsbanner_link_check;
alter table public.aktionsbanner add constraint aktionsbanner_link_check
  check (link is null or (left(link, 1) <> '/' and link !~ '^[a-z][a-z0-9+.-]*:' and char_length(link) <= 200));

create index if not exists faq_status_reihenfolge_idx on public.faq (status, reihenfolge);
create index if not exists aktionsbanner_status_zeit_idx on public.aktionsbanner (status, sichtbar_von, sichtbar_bis);

-- geaendert_am bei jeder Änderung selbst setzen (ignoriert mitgeschickte Werte)
create or replace function public.faq_geaendert_am_setzen()
returns trigger
language plpgsql
as $$
begin
  new.geaendert_am := now();
  return new;
end;
$$;

drop trigger if exists faq_geaendert_am on public.faq;
create trigger faq_geaendert_am
  before update on public.faq
  for each row execute function public.faq_geaendert_am_setzen();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.faq           enable row level security;
alter table public.aktionsbanner enable row level security;

revoke all on public.faq, public.aktionsbanner from anon, authenticated;

-- Besucher und Angemeldete: lesen
grant select on public.faq, public.aktionsbanner to anon, authenticated;
-- Admin pflegt (die Policies lassen nur den Admin durch)
grant insert, update, delete on public.faq, public.aktionsbanner to authenticated;

do $$
declare
  r record;
begin
  for r in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('faq', 'aktionsbanner')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end;
$$;

-- faq
create policy faq_lesen_besucher on public.faq
  for select to anon
  using (status = 'veroeffentlicht');
create policy faq_lesen_angemeldet on public.faq
  for select to authenticated
  using (status = 'veroeffentlicht' or (select public.ist_admin()));
create policy faq_anlegen_admin on public.faq
  for insert to authenticated
  with check ((select public.ist_admin()));
create policy faq_aendern_admin on public.faq
  for update to authenticated
  using ((select public.ist_admin()))
  with check ((select public.ist_admin()));
create policy faq_loeschen_admin on public.faq
  for delete to authenticated
  using ((select public.ist_admin()));

-- aktionsbanner: veröffentlicht und im Gültigkeitszeitraum
create policy aktionsbanner_lesen_besucher on public.aktionsbanner
  for select to anon
  using (status = 'veroeffentlicht' and now() between sichtbar_von and sichtbar_bis);
create policy aktionsbanner_lesen_angemeldet on public.aktionsbanner
  for select to authenticated
  using (
    (status = 'veroeffentlicht' and now() between sichtbar_von and sichtbar_bis)
    or (select public.ist_admin())
  );
create policy aktionsbanner_anlegen_admin on public.aktionsbanner
  for insert to authenticated
  with check ((select public.ist_admin()));
create policy aktionsbanner_aendern_admin on public.aktionsbanner
  for update to authenticated
  using ((select public.ist_admin()))
  with check ((select public.ist_admin()));
create policy aktionsbanner_loeschen_admin on public.aktionsbanner
  for delete to authenticated
  using ((select public.ist_admin()));

commit;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- Prüfen (nur im SQL Editor):
--   select relrowsecurity from pg_class where relname in ('faq', 'aktionsbanner');  -- beide true
--   select grantee, table_name, privilege_type from information_schema.role_table_grants
--     where table_name in ('faq', 'aktionsbanner') order by table_name, grantee;
-- Als Besucher simulieren (anon sieht nur veröffentlichte Zeilen):
--   set role anon;
--   select faq_id, frage, status from public.faq;
--   reset role;
-- ---------------------------------------------------------------------
