-- =============================================================
-- FLOW — calendar_notes: cleanup finale
-- Migration: 20260407000009
-- Corregge 20260407000007 e 20260407000008:
--   - drop policy duplicate "notes: *" (naming sbagliato da 007)
--   - rimuove default errato '' su body
--   - aggiunge CHECK char_length(body) > 0
--   - corregge FK created_by/updated_by: auth.users → public.users
-- =============================================================

-- 1. Drop policy duplicate con naming sbagliato
drop policy if exists "notes: member read"    on public.calendar_notes;
drop policy if exists "notes: editor write"   on public.calendar_notes;
drop policy if exists "notes: editor update"  on public.calendar_notes;
drop policy if exists "notes: manager delete" on public.calendar_notes;

-- 2. Rimuove il default errato '' su body
alter table public.calendar_notes alter column body drop default;

-- 3. Aggiunge CHECK non-empty su body
alter table public.calendar_notes
  add constraint calendar_notes_body_nonempty check (char_length(body) > 0);

-- 4. Corregge FK: auth.users → public.users (coerente col resto dello schema)
alter table public.calendar_notes drop constraint calendar_notes_created_by_fkey;
alter table public.calendar_notes drop constraint calendar_notes_updated_by_fkey;

alter table public.calendar_notes
  add constraint calendar_notes_created_by_fkey
  foreign key (created_by) references public.users (id) on delete set null;

alter table public.calendar_notes
  add constraint calendar_notes_updated_by_fkey
  foreign key (updated_by) references public.users (id) on delete set null;
