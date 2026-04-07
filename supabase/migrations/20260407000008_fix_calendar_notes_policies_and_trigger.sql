-- =============================================================
-- FLOW — calendar_notes: policy naming fix + trigger
-- Migration: 20260407000008
-- Corregge 20260407000007:
--   - policy naming allineato alla convenzione "table: role op"
--   - SELECT ristretto a editor+ (era is_venue_member)
--   - aggiunge trg_calendar_notes_updated_at
-- =============================================================

drop policy if exists "calendar_notes_select" on public.calendar_notes;
drop policy if exists "calendar_notes_insert" on public.calendar_notes;
drop policy if exists "calendar_notes_update" on public.calendar_notes;
drop policy if exists "calendar_notes_delete" on public.calendar_notes;

create policy "calendar_notes: editor read" on public.calendar_notes
  for select using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
    or public.is_super_admin()
  );

create policy "calendar_notes: editor write" on public.calendar_notes
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "calendar_notes: editor update" on public.calendar_notes
  for update using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "calendar_notes: manager delete" on public.calendar_notes
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager') or public.is_super_admin()
  );

drop trigger if exists trg_calendar_notes_updated_at on public.calendar_notes;
create trigger trg_calendar_notes_updated_at
  before update on public.calendar_notes
  for each row execute function public.set_updated_at();
