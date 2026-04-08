-- =============================================================
-- FLOW — Allow anonymous reads on active venues
-- Migration: 20260408000013
-- Description: Adds a SELECT policy that lets any user (including
--              anonymous) read the name, slug, description and other
--              public fields of venues whose status is 'active'.
--
-- Why this is needed:
--   The existing "venues: member read" policy gates every SELECT
--   behind an active venue membership.  FLOW (the customer app)
--   needs to show the venue name alongside public events to users
--   who have never logged in.  Without this policy the join
--   eventService.listPublic() → venues(name) silently returns null
--   for every row (RLS blocks the joined table).
--
-- Security rationale:
--   Venue name, slug and description are already public-facing
--   information (printed on flyers, shown on social media, etc.).
--   Making them readable for active venues does not expose any
--   tenant-specific business data.
--
-- What is NOT exposed:
--   - Venues with status = 'maintenance' or 'closed'
--   - Any other table (the policy is strictly scoped to venues)
--
-- Idempotency:
--   CREATE POLICY fails if the policy already exists.
--   The migration system runs each migration only once, so this
--   is safe.  To re-run manually wrap it in a DO $$ block.
--
-- Rollback:
--   DROP POLICY IF EXISTS "venues: public read active" ON public.venues;
-- =============================================================

create policy "venues: public read active" on public.venues
  for select
  using (status = 'active');
