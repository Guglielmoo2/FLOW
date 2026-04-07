-- calendar_notes: note giornaliere per venue, usate da EventsAgenda
-- Rollback: DROP TABLE public.calendar_notes;

CREATE TABLE IF NOT EXISTS public.calendar_notes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id    uuid NOT NULL REFERENCES public.venues(id) ON DELETE CASCADE,
  note_date   date NOT NULL,
  body        text NOT NULL CHECK (char_length(body) > 0),
  updated_by  uuid REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT calendar_notes_venue_date_unique UNIQUE (venue_id, note_date)
);

-- Index per query per venue + range di date
CREATE INDEX IF NOT EXISTS calendar_notes_venue_date_idx
  ON public.calendar_notes (venue_id, note_date);

-- RLS
ALTER TABLE public.calendar_notes ENABLE ROW LEVEL SECURITY;

-- SELECT: qualsiasi membro del venue (viewer+)
CREATE POLICY "calendar_notes_select" ON public.calendar_notes
  FOR SELECT USING (
    is_venue_member(venue_id) OR is_super_admin()
  );

-- INSERT: editor+
CREATE POLICY "calendar_notes_insert" ON public.calendar_notes
  FOR INSERT WITH CHECK (
    has_venue_role(venue_id, 'editor', 'manager', 'venue_admin', 'super_admin') OR is_super_admin()
  );

-- UPDATE: editor+
CREATE POLICY "calendar_notes_update" ON public.calendar_notes
  FOR UPDATE USING (
    has_venue_role(venue_id, 'editor', 'manager', 'venue_admin', 'super_admin') OR is_super_admin()
  );

-- DELETE: manager+
CREATE POLICY "calendar_notes_delete" ON public.calendar_notes
  FOR DELETE USING (
    has_venue_role(venue_id, 'manager', 'venue_admin', 'super_admin') OR is_super_admin()
  );
