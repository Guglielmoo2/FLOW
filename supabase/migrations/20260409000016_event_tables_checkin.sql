-- Migration 016: add check-in fields to event_tables
-- Tracks who is seated at a table and when they sat down.
-- guest_name: free-text, typically pulled from the booking's guest_name
-- seated_at: timestamp when the table was marked occupied (check-in moment)

alter table public.event_tables
  add column if not exists guest_name text,
  add column if not exists seated_at timestamptz;

-- Rollback:
-- alter table public.event_tables drop column if exists guest_name;
-- alter table public.event_tables drop column if exists seated_at;
