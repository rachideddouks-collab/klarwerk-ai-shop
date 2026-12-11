-- =====================================================================
-- Klarwerk AI – Kontaktanfragen aus dem Chat (Tag 54, Teil B)
-- Im Supabase-Dashboard: SQL Editor → New query → diesen Inhalt einfügen → Run.
-- Mehrfach ausführbar. Datenmodell: docs/datenmodell.md, Abschnitt kontaktanfrage.
--
-- Eine Zeile je Anfrage aus dem Formular im Chatfenster. Schreiben darf nur
-- die Funktion „chat“ mit dem Server-Zugang (service_role, umgeht RLS), und
-- sie speichert nur Anfragen aus der lokalen Vorschau. Besucher und
-- angemeldete Konten haben keine Rechte; das Lesen für Admins folgt in Teil C.
-- =====================================================================

begin;

create table if not exists public.kontaktanfrage (
  anfrage_id    bigint generated always as identity primary key,
  erfasst_am    timestamptz not null default now(),
  gespraech_id  uuid not null,
  seite         text check (seite is null or (left(seite, 1) = '/' and char_length(seite) <= 200)),
  name          text not null check (char_length(name) between 2 and 100),
  email         text not null check (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  anliegen      text not null check (char_length(anliegen) between 10 and 1000),
  status        text not null default 'offen' check (status in ('offen', 'erledigt'))
);

create index if not exists kontaktanfrage_erfasst_am_idx on public.kontaktanfrage (erfasst_am);
create index if not exists kontaktanfrage_gespraech_idx on public.kontaktanfrage (gespraech_id);

-- RLS an, keine Richtlinien: über die Website und die Data API ist nichts lesbar.
alter table public.kontaktanfrage enable row level security;
revoke all on public.kontaktanfrage from public, anon, authenticated;
-- Die Funktion schreibt mit dem Server-Zugang. Lesen braucht sie nur zum
-- Zählen für die Grenzen (3 je Gespräch, 50 je Tag).
grant select, insert on public.kontaktanfrage to service_role;

commit;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- Löschfrist (pg_cron), läuft nach dem commit für sich:
--   täglich 03:57 UTC alle Anfragen löschen, die älter als 30 Tage sind.
-- cron.schedule mit demselben Namen ersetzt den Auftrag.
-- ---------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'klarwerk-kontaktanfragen-loeschen',
  '57 3 * * *',
  $job$delete from public.kontaktanfrage where erfasst_am < now() - interval '30 days'$job$
);

-- ---------------------------------------------------------------------
-- Prüfen (nur im SQL Editor):
--   select relrowsecurity from pg_class where relname = 'kontaktanfrage';   -- true
--   select grantee, privilege_type from information_schema.role_table_grants
--     where table_name = 'kontaktanfrage';   -- keine Zeile für anon oder authenticated
--   select jobname, schedule from cron.job where jobname = 'klarwerk-kontaktanfragen-loeschen';
-- Letzte Anfragen ansehen:
--   select anfrage_id, erfasst_am, name, email, left(anliegen, 60) as anliegen, status
--     from public.kontaktanfrage order by erfasst_am desc limit 20;
-- ---------------------------------------------------------------------
