-- =============================================================
-- FLOW — Reserved bottles list for event_tables
-- Migration: 20260408000015
-- Description: Adds a jsonb column `reserved_bottles` to
--              event_tables so staff can record which bottles
--              have been pre-ordered for a table.
--
-- Design:
--   Stored as jsonb (string[]) rather than a separate table
--   because:
--   - The list is always read/written together with the table row
--   - No individual bottle needs its own FK or metadata yet
--   - Avoids a join on every Operations page load
--
--   Default is an empty json array so the column is never null,
--   which simplifies app logic.
--
-- Example value:
--   ["Dom Perignon", "Grey Goose", "Moët"]
--
-- Rollback:
--   ALTER TABLE public.event_tables
--     DROP COLUMN IF EXISTS reserved_bottles;
-- =============================================================

alter table public.event_tables
  add column if not exists reserved_bottles jsonb not null default '[]'::jsonb;

comment on column public.event_tables.reserved_bottles is
  'Ordered list of bottle names pre-reserved for this table. jsonb string array.';
