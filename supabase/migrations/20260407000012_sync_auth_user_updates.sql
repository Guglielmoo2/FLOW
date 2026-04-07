-- =============================================================
-- FLOW — Sync public.users when auth.users is updated
-- Migration: 20260407000012
-- Description: Trigger that keeps public.users in sync whenever
--              a user changes their email or OAuth metadata
--              (name, avatar_url) via auth.users.
--
-- Why this is needed:
--   Migration 005 (handle_new_user) only fires on INSERT.
--   If a user changes their email or re-authenticates with an
--   OAuth provider that refreshes their name/avatar, public.users
--   drifts out of sync. All RLS policies and app queries read
--   from public.users, so stale data causes subtle bugs.
--
-- What is synced:
--   - email         → from new.email (updated when user confirms new email)
--   - name          → re-resolved with the same priority logic as INSERT
--   - avatar_url    → re-resolved with the same priority logic as INSERT
--   - updated_at    → always refreshed when any of the above changes
--
-- What is NOT synced:
--   - global_role   → security-critical; never read from user metadata
--   - id            → immutable PK
--   - created_at    → immutable
--
-- Idempotency:
--   - CREATE OR REPLACE FUNCTION → safe to re-run
--   - DROP TRIGGER IF EXISTS before CREATE → safe to re-run
--   - UPDATE ... WHERE id = new.id → no-op if row is missing
--     (edge case: public.users row deleted manually — does not error)
-- =============================================================

-- ------------------------------------
-- FUNCTION
-- ------------------------------------
-- SECURITY DEFINER: required because public.users has RLS enabled.
-- The calling context during an auth.users UPDATE may be the
-- service role or the user themselves; either way we need a
-- guaranteed write path.
--
-- search_path = '': prevents search_path injection attacks.
-- All object references must be fully qualified.

create or replace function public.handle_user_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name      text;
  v_avatar    text;
begin
  -- ----------------------------------------------------------
  -- Only act when something relevant actually changed.
  -- This avoids unnecessary writes on unrelated auth.users
  -- updates (e.g. last_sign_in_at refresh, token rotation).
  -- ----------------------------------------------------------
  if new.email         is not distinct from old.email
     and new.raw_user_meta_data is not distinct from old.raw_user_meta_data
  then
    return new;
  end if;

  -- ----------------------------------------------------------
  -- Resolve display name — same priority logic as handle_new_user
  -- ----------------------------------------------------------
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'name'),       ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'),  ''),
    nullif(trim(new.raw_user_meta_data->>'user_name'),  ''),
    split_part(new.email, '@', 1)
  );

  -- ----------------------------------------------------------
  -- Resolve avatar URL — same priority logic as handle_new_user
  -- ----------------------------------------------------------
  v_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data->>'picture'),    '')
  );

  -- ----------------------------------------------------------
  -- Update the public profile row.
  -- If no row exists (manual deletion edge case), do nothing —
  -- handle_new_user would have created it, and a missing row
  -- is a bigger problem handled elsewhere.
  -- ----------------------------------------------------------
  update public.users
  set
    email      = new.email,
    name       = v_name,
    avatar_url = v_avatar,
    updated_at = now()
  where id = new.id;

  return new;
end;
$$;

comment on function public.handle_user_updated() is
  'Triggered after UPDATE on auth.users. Keeps public.users.email, name and avatar_url in sync.';

-- ------------------------------------
-- TRIGGER
-- ------------------------------------

drop trigger if exists on_auth_user_updated on auth.users;

create trigger on_auth_user_updated
  after update on auth.users
  for each row
  execute function public.handle_user_updated();

-- ------------------------------------
-- ROLLBACK NOTES
-- ------------------------------------
-- To undo:
--   DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
--   DROP FUNCTION IF EXISTS public.handle_user_updated();
-- Effect: public.users.email / name / avatar_url will no longer
--         auto-sync on auth updates. Manual sync or a one-off
--         UPDATE query would be needed for affected rows.
