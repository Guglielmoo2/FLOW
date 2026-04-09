-- Migration 017: add staff_id FK to bookings
-- Links a booking to the PR staff member who generated it.
-- Used to compute per-PR revenue and table count in Staffing.

alter table public.bookings
  add column if not exists staff_id uuid references public.staff_members(id) on delete set null;

create index if not exists idx_bookings_staff_id on public.bookings(staff_id);

-- Rollback:
-- drop index if exists idx_bookings_staff_id;
-- alter table public.bookings drop column if exists staff_id;
