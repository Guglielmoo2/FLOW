-- =============================================================
-- FLOW — calendar_notes
-- Migration: 20260407000007
-- Description: Note giornaliere per venue, usate da EventsAgenda
-- Corrette da 20260407000008 e 20260407000009
--
-- Rollback:
--   DROP TABLE public.calendar_notes;
-- =============================================================

create table if not exists public.calendar_notes (
  id          uuid        primary key default gen_random_uuid(),
  venue_id    uuid        not null references public.venues (id) on delete cascade,
  note_date   date        not null,
  body        text        not null,
  created_by  uuid        references public.users (id) on delete set null,
  updated_by  uuid        references public.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint calendar_notes_venue_date_unique unique (venue_id, note_date),
  constraint calendar_notes_body_nonempty     check (char_length(body) > 0)
);

comment on table public.calendar_notes is
  'One note per day per venue — used by EventsAgenda calendar. Upsert by (venue_id, note_date).';

-- Index per query per venue + range di date (caricamento mensile)
create index if not exists calendar_notes_venue_date_idx
  on public.calendar_notes (venue_id, note_date);

-- updated_at auto-aggiornato (riusa set_updated_at() definita in migration 001)
drop trigger if exists trg_calendar_notes_updated_at on public.calendar_notes;
create trigger trg_calendar_notes_updated_at
  before update on public.calendar_notes
  for each row execute function public.set_updated_at();

-- RLS
alter table public.calendar_notes enable row level security;

-- SELECT: editor+ (contenuto editoriale, non operational data per tutto lo staff)
create policy "calendar_notes: editor read" on public.calendar_notes
  for select using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
    or public.is_super_admin()
  );

-- INSERT: editor+
create policy "calendar_notes: editor write" on public.calendar_notes
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

-- UPDATE: editor+
create policy "calendar_notes: editor update" on public.calendar_notes
  for update using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

-- DELETE: manager+
create policy "calendar_notes: manager delete" on public.calendar_notes
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager') or public.is_super_admin()
  );
