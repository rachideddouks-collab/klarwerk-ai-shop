-- =====================================================================
-- Klarwerk AI – Chat-Auswertung in der Verwaltung (Tag 54, Teil C)
-- Im Supabase-Dashboard: SQL Editor → New query → diesen Inhalt einfügen → Run.
-- Mehrfach ausführbar. Voraussetzung: schema.sql (Funktion ist_admin),
-- chat_protokoll.sql und kontaktanfrage.sql sind ausgeführt.
-- Datenmodell: docs/datenmodell.md, Abschnitt „Rechte (Rollen-Matrix)“.
--
-- Zwei Schlösser, beide nötig:
--   1. grant: welche Spalten die Rolle authenticated überhaupt ansprechen darf;
--   2. RLS-Richtlinie: welche Zeilen sie sieht – nur wenn ist_admin() wahr ist.
-- Besucher (anon) bekommen nichts. Kunden haben zwar das Spaltenrecht, sehen
-- aber wegen der Richtlinie keine einzige Zeile.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- chat_protokoll: Admin liest Zahlen, aber nicht frage und antwort
-- ---------------------------------------------------------------------
revoke all on public.chat_protokoll from anon, authenticated;
grant select (protokoll_id, erfasst_am, gespraech_id, frage_nr, seite, geraet, modell,
              anweisung_version, status, fehlercode, tokens_ein, tokens_aus, kosten_usd,
              antwortzeit_ms)
  on public.chat_protokoll to authenticated;

drop policy if exists chat_protokoll_lesen_admin on public.chat_protokoll;
create policy chat_protokoll_lesen_admin on public.chat_protokoll
  for select to authenticated
  using ((select public.ist_admin()));

-- ---------------------------------------------------------------------
-- kontaktanfrage: Admin liest alles und ändert nur den Status
-- ---------------------------------------------------------------------
revoke all on public.kontaktanfrage from anon, authenticated;
grant select on public.kontaktanfrage to authenticated;
grant update (status) on public.kontaktanfrage to authenticated;

drop policy if exists kontaktanfrage_lesen_admin on public.kontaktanfrage;
create policy kontaktanfrage_lesen_admin on public.kontaktanfrage
  for select to authenticated
  using ((select public.ist_admin()));

drop policy if exists kontaktanfrage_status_admin on public.kontaktanfrage;
create policy kontaktanfrage_status_admin on public.kontaktanfrage
  for update to authenticated
  using ((select public.ist_admin()))
  with check ((select public.ist_admin()));

commit;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- Prüfen (nur im SQL Editor):
--   select tablename, policyname, cmd from pg_policies
--     where tablename in ('chat_protokoll', 'kontaktanfrage');      -- drei Richtlinien
--   select table_name, column_name, privilege_type from information_schema.column_privileges
--     where grantee = 'authenticated' and table_name in ('chat_protokoll', 'kontaktanfrage')
--     order by 1, 3, 2;   -- chat_protokoll ohne frage und antwort; kontaktanfrage: update nur status
--   select grantee, privilege_type from information_schema.role_table_grants
--     where table_name in ('chat_protokoll', 'kontaktanfrage') and grantee = 'anon';   -- keine Zeile
-- ---------------------------------------------------------------------
