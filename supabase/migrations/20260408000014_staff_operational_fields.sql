-- =============================================================
-- FLOW — Operational fields for staff_members
-- Migration: 20260408000014
-- Description: Adds shift schedule and performance fields to
--              the staff_members table.
--
-- New columns:
--   shift_start  TIME NULL  — start of scheduled shift (e.g. '22:00')
--   shift_end    TIME NULL  — end of scheduled shift   (e.g. '04:00')
--   performance  SMALLINT NOT NULL DEFAULT 0
--                CHECK (performance BETWEEN 0 AND 100)
--                — 0–100 score set by managers; shown as progress bar in UI
--
-- Why these and not revenue/tables_managed:
--   totalRevenueGenerated and tablesManaged are computed from bookings
--   (which don't yet have a staff_id FK).  Adding denormalized counters
--   now would drift from the source of truth.  They will be added once
--   the bookings → staff relationship is modelled.
--
-- Rollback:
--   ALTER TABLE public.staff_members
--     DROP COLUMN IF EXISTS shift_start,
--     DROP COLUMN IF EXISTS shift_end,
--     DROP COLUMN IF EXISTS performance;
-- =============================================================

alter table public.staff_members
  add column if not exists shift_start  time     null,
  add column if not exists shift_end    time     null,
  add column if not exists performance  smallint not null default 0
    constraint staff_performance_range check (performance between 0 and 100);

comment on column public.staff_members.shift_start  is 'Scheduled shift start time (local to venue timezone).';
comment on column public.staff_members.shift_end    is 'Scheduled shift end time (local to venue timezone; may be next day).';
comment on column public.staff_members.performance  is 'Manager-set performance score 0–100. Shown as a progress bar in the Staffing UI.';
