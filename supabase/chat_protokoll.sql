-- =====================================================================
-- Klarwerk AI – Chat-Protokoll (Tag 53, Chat-Assistent)
-- Im Supabase-Dashboard: SQL Editor → New query → diesen Inhalt einfügen → Run.
-- Mehrfach ausführbar. Datenmodell: docs/datenmodell.md, Abschnitt chat_protokoll.
--
-- Eine Zeile je Antwort. Schreiben darf nur die Funktion „chat“ mit dem
-- Server-Zugang (service_role, umgeht RLS). Besucher und angemeldete Konten
-- haben keine Rechte: Lesen nur im Dashboard (Table Editor).
-- =====================================================================

begin;

create table if not exists public.chat_protokoll (
  protokoll_id      bigint generated always as identity primary key,
  erfasst_am        timestamptz not null default now(),
  gespraech_id      uuid not null,
  frage_nr          smallint not null check (frage_nr between 1 and 99),
  seite             text check (seite is null or (left(seite, 1) = '/' and char_length(seite) <= 200)),
  geraet            text not null check (geraet in ('handy', 'desktop')),
  modell            text not null,
  anweisung_version text not null,
  status            text not null check (status in ('ok', 'abgelehnt', 'fehler')),
  fehlercode        text check (fehlercode is null or char_length(fehlercode) <= 60),
  tokens_ein        integer check (tokens_ein is null or tokens_ein >= 0),
  tokens_aus        integer check (tokens_aus is null or tokens_aus >= 0),
  kosten_usd        numeric(10, 6) check (kosten_usd is null or kosten_usd >= 0),
  antwortzeit_ms    integer not null check (antwortzeit_ms >= 0),
  frage             text check (frage is null or char_length(frage) <= 500),
  antwort           text check (antwort is null or char_length(antwort) <= 4000)
);

create index if not exists chat_protokoll_erfasst_am_idx on public.chat_protokoll (erfasst_am);

-- RLS an, keine Richtlinien: über die Website und die Data API ist nichts lesbar.
alter table public.chat_protokoll enable row level security;
revoke all on public.chat_protokoll from public, anon, authenticated;
-- Die Funktion schreibt mit dem Server-Zugang; nur Einfügen ist nötig.
grant insert on public.chat_protokoll to service_role;

commit;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- Löschfristen (pg_cron), läuft nach dem commit für sich:
--   täglich 03:37 UTC Frage und Antwort leeren, wenn älter als 30 Tage;
--   täglich 03:47 UTC ganze Zeilen löschen, wenn älter als 12 Monate.
-- cron.schedule mit demselben Namen ersetzt den Auftrag.
-- ---------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'klarwerk-chat-texte-leeren',
  '37 3 * * *',
  $job$update public.chat_protokoll set frage = null, antwort = null
       where erfasst_am < now() - interval '30 days' and (frage is not null or antwort is not null)$job$
);

select cron.schedule(
  'klarwerk-chat-protokoll-loeschen',
  '47 3 * * *',
  $job$delete from public.chat_protokoll where erfasst_am < now() - interval '12 months'$job$
);

-- ---------------------------------------------------------------------
-- Prüfen (nur im SQL Editor):
--   select relrowsecurity from pg_class where relname = 'chat_protokoll';   -- true
--   select grantee, privilege_type from information_schema.role_table_grants
--     where table_name = 'chat_protokoll';   -- keine Zeile für anon oder authenticated
--   select jobname, schedule from cron.job where jobname like 'klarwerk-chat%';
-- Letzte Antworten mit Kosten ansehen:
--   select erfasst_am, frage_nr, status, fehlercode, tokens_ein, tokens_aus, kosten_usd, antwortzeit_ms
--     from public.chat_protokoll order by erfasst_am desc limit 20;
-- ---------------------------------------------------------------------
