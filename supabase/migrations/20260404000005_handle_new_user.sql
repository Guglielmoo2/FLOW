-- =============================================================
-- FLOW — Auto-create public.users on auth signup
-- Migration: 20260404000005
-- Description: Trigger function that mirrors a new auth.users row
--              into public.users immediately after signup.
--
-- Why this is needed:
--   All RLS policies resolve auth.uid() against public.users.
--   Without this trigger, a newly registered user has no row in
--   public.users and every policy check fails silently.
--
-- Idempotency:
--   - CREATE OR REPLACE FUNCTION → safe to re-run
--   - DROP TRIGGER IF EXISTS before CREATE → safe to re-run
--   - INSERT ... ON CONFLICT (id) DO NOTHING → safe if trigger
--     somehow fires twice on the same user
-- =============================================================

-- ------------------------------------
-- FUNCTION
-- ------------------------------------
-- SECURITY DEFINER: runs as the function owner (postgres/service role),
-- not as the calling user. Required because the INSERT target
-- (public.users) has RLS enabled, and at signup time auth.uid()
-- returns the new user's id — but their public.users row does not
-- yet exist, so the RLS "insert own id" policy would reject the write.
--
-- search_path = '': best-practice for SECURITY DEFINER functions.
-- Prevents search_path injection attacks by requiring fully-qualified
-- names for all objects.

create or replace function public.handle_new_user()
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
  -- Resolve display name
  -- Priority order, first non-null non-empty value wins:
  --   1. raw_user_meta_data->>'name'
  --      Set when using supabase.auth.signUp({ data: { name: '...' } })
  --      Also set by most OAuth providers (generic key).
  --   2. raw_user_meta_data->>'full_name'
  --      Set by Google OAuth.
  --   3. raw_user_meta_data->>'user_name'
  --      Set by GitHub OAuth.
  --   4. split_part(email, '@', 1)
  --      Last resort: the part of the email before '@'.
  --      Always available, never empty, human-readable enough.
  -- ----------------------------------------------------------
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'name'),       ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'),  ''),
    nullif(trim(new.raw_user_meta_data->>'user_name'),  ''),
    split_part(new.email, '@', 1)
  );

  -- ----------------------------------------------------------
  -- Resolve avatar URL
  -- Priority order:
  --   1. raw_user_meta_data->>'avatar_url'
  --      Standard Supabase key; set by GitHub, Discord, etc.
  --   2. raw_user_meta_data->>'picture'
  --      Set by Google OAuth.
  --   3. NULL — column is nullable, acceptable fallback.
  -- ----------------------------------------------------------
  v_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data->>'picture'),    '')
  );

  -- ----------------------------------------------------------
  -- Insert the public profile row.
  -- global_role is intentionally NOT read from metadata:
  --   it must only ever be set by a direct DB admin action,
  --   never by user-controlled signup data.
  -- ----------------------------------------------------------
  insert into public.users (
    id,
    email,
    name,
    avatar_url,
    global_role,
    created_at,
    updated_at
  )
  values (
    new.id,
    new.email,
    v_name,
    v_avatar,
    null,          -- global_role: always null at signup
    now(),
    now()
  )
  on conflict (id) do nothing;
  -- ON CONFLICT DO NOTHING: if somehow this trigger fires twice
  -- for the same user (e.g. during a migration replay), it is
  -- silent and safe. The existing row is preserved as-is.

  return new;
end;
$$;

comment on function public.handle_new_user() is
  'Triggered after INSERT on auth.users. Creates the matching public.users profile row.';

-- ------------------------------------
-- TRIGGER
-- ------------------------------------
-- Drop first to make this migration idempotent (safe to re-run).

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Note: COMMENT ON TRIGGER requires ownership of auth.users (Supabase restriction).
-- The trigger is documented in IMPLEMENTATION_NOTES.md instead.
