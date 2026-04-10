-- ================================================================
-- Migration 022 — Security Hardening
-- Fixes:
--   1. search_path mutable su 5 funzioni (advisor WARN)
--   2. RLS messages_update_read_at WITH CHECK (true) (advisor WARN)
--   3. FK non indicizzate su 4 colonne (advisor INFO)
--
-- Rollback:
--   Le funzioni possono essere ricreate senza SET search_path.
--   La policy può essere ricreata con WITH CHECK (true).
--   Gli indici possono essere droppati con DROP INDEX IF EXISTS.
-- ================================================================

-- ----------------------------------------------------------------
-- 1. FIX search_path MUTABLE — 5 funzioni
--    Aggiunge SET search_path = '' a ogni funzione security definer.
--    I nomi delle tabelle/schemi erano già fully-qualified nel body,
--    quindi nessuna altra modifica è necessaria.
-- ----------------------------------------------------------------

-- 1a. set_updated_at — trigger generico per auto-aggiornare updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1b. is_venue_member — controlla se l'utente è membro attivo di un venue
create or replace function public.is_venue_member(p_venue_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.venue_memberships
    where user_id = auth.uid()
      and venue_id = p_venue_id
      and status = 'active'
  );
$$;

-- 1c. has_venue_role — controlla se l'utente ha uno dei ruoli specificati
create or replace function public.has_venue_role(
  p_venue_id  uuid,
  variadic p_roles public.venue_role[]
)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.venue_memberships
    where user_id = auth.uid()
      and venue_id = p_venue_id
      and role = any(p_roles)
      and status = 'active'
  );
$$;

-- 1d. is_super_admin — controlla se l'utente è global super_admin
create or replace function public.is_super_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid()
      and global_role = 'super_admin'
  );
$$;

-- 1e. fn_update_conversation_last_message — trigger per aggiornare last_message_at
create or replace function public.fn_update_conversation_last_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
    set last_message_at = new.created_at
    where id = new.conversation_id;
  return new;
end;
$$;

-- ----------------------------------------------------------------
-- 2. FIX RLS — messages_update_read_at WITH CHECK (true)
--    La policy permetteva di aggiornare qualsiasi campo sulle righe
--    autorizzate. Sostituiamo WITH CHECK (true) con la stessa
--    condizione del USING clause, così il post-update row deve
--    ancora soddisfare le stesse restrizioni di accesso.
-- ----------------------------------------------------------------

drop policy if exists "messages_update_read_at" on public.messages;

create policy "messages_update_read_at"
  on public.messages for update
  using (
    sender_id <> auth.uid()
    and conversation_id in (
      select id from public.conversations where user_id = auth.uid()
      union
      select c.id from public.conversations c
      where public.has_venue_role(c.venue_id, 'staff', 'editor', 'manager', 'venue_admin', 'super_admin')
    )
  )
  with check (
    sender_id <> auth.uid()
    and conversation_id in (
      select id from public.conversations where user_id = auth.uid()
      union
      select c.id from public.conversations c
      where public.has_venue_role(c.venue_id, 'staff', 'editor', 'manager', 'venue_admin', 'super_admin')
    )
  );

-- ----------------------------------------------------------------
-- 3. FIX FK NON INDICIZZATE — 4 colonne
--    Le FK su colonne *_updated_by mancavano di un indice.
--    Impatto basso ma segnalato dall'advisor di performance.
-- ----------------------------------------------------------------

-- calendar_notes.created_by → users
create index if not exists idx_calendar_notes_created_by
  on public.calendar_notes (created_by);

-- calendar_notes.updated_by → users
create index if not exists idx_calendar_notes_updated_by
  on public.calendar_notes (updated_by);

-- events.updated_by → users (created_by già indicizzato in migration 002)
create index if not exists idx_events_updated_by
  on public.events (updated_by);

-- event_templates.updated_by → users (created_by già indicizzato in migration 002)
create index if not exists idx_templates_updated_by
  on public.event_templates (updated_by);
