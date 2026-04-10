-- ================================================================
-- Migration 019 — Messages & Conversations
-- Schema minimo per chat 1-1 tra user e venue.
-- Realtime è opzionale in futuro; per ora solo CRUD.
-- ================================================================

-- ── Conversations ────────────────────────────────────────────────
create table if not exists public.conversations (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.users(id) on delete cascade,
  venue_id         uuid not null references public.venues(id) on delete cascade,
  last_message_at  timestamptz,
  created_at       timestamptz not null default now(),
  constraint uq_conversations_user_venue unique (user_id, venue_id)
);

create index if not exists idx_conversations_user_id
  on public.conversations(user_id);
create index if not exists idx_conversations_venue_id
  on public.conversations(venue_id);
create index if not exists idx_conversations_last_message_at
  on public.conversations(last_message_at desc nulls last);

-- ── Messages ─────────────────────────────────────────────────────
create table if not exists public.messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.conversations(id) on delete cascade,
  sender_id        uuid not null references public.users(id) on delete cascade,
  body             text not null
    check (char_length(body) >= 1 and char_length(body) <= 2000),
  read_at          timestamptz,
  created_at       timestamptz not null default now()
);

create index if not exists idx_messages_conversation_id
  on public.messages(conversation_id);
create index if not exists idx_messages_sender_id
  on public.messages(sender_id);
create index if not exists idx_messages_created_at
  on public.messages(created_at);

-- ── Trigger: aggiorna last_message_at sulla conversazione ────────
create or replace function public.fn_update_conversation_last_message()
returns trigger
language plpgsql
security definer
as $$
begin
  update public.conversations
    set last_message_at = new.created_at
    where id = new.conversation_id;
  return new;
end;
$$;

create trigger trg_messages_update_conversation
  after insert on public.messages
  for each row execute function public.fn_update_conversation_last_message();

-- ── RLS — Conversations ──────────────────────────────────────────
alter table public.conversations enable row level security;

-- Utente vede le proprie conversazioni
create policy "conversations_select_own"
  on public.conversations for select
  using (user_id = auth.uid());

-- Utente crea solo le proprie conversazioni
create policy "conversations_insert_own"
  on public.conversations for insert
  with check (user_id = auth.uid());

-- Staff del venue può vedere le conversazioni del venue (futuro manager reply)
create policy "conversations_select_venue_staff"
  on public.conversations for select
  using (has_venue_role(venue_id, 'staff', 'editor', 'manager', 'venue_admin', 'super_admin'));

-- ── RLS — Messages ───────────────────────────────────────────────
alter table public.messages enable row level security;

-- Utente può leggere i messaggi delle proprie conversazioni
create policy "messages_select_own_conversation"
  on public.messages for select
  using (
    conversation_id in (
      select id from public.conversations where user_id = auth.uid()
    )
  );

-- Staff del venue può leggere i messaggi delle conversazioni del venue
create policy "messages_select_venue_staff"
  on public.messages for select
  using (
    conversation_id in (
      select c.id from public.conversations c
      where has_venue_role(c.venue_id, 'staff', 'editor', 'manager', 'venue_admin', 'super_admin')
    )
  );

-- Utente può inserire solo con sender_id = se stesso, nella propria conversazione
create policy "messages_insert_own"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and conversation_id in (
      select id from public.conversations where user_id = auth.uid()
    )
  );

-- Staff può inserire messaggi nelle conversazioni del suo venue (reply)
create policy "messages_insert_venue_staff"
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and conversation_id in (
      select c.id from public.conversations c
      where has_venue_role(c.venue_id, 'staff', 'editor', 'manager', 'venue_admin', 'super_admin')
    )
  );

-- Solo il destinatario (non il mittente) può aggiornare read_at
create policy "messages_update_read_at"
  on public.messages for update
  using (
    sender_id <> auth.uid()
    and conversation_id in (
      select id from public.conversations where user_id = auth.uid()
      union
      select c.id from public.conversations c
      where has_venue_role(c.venue_id, 'staff', 'editor', 'manager', 'venue_admin', 'super_admin')
    )
  )
  with check (true);
