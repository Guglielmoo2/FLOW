-- =============================================================
-- FLOW — Initial Schema
-- Migration: 20260403000001
-- Description: Create all enums and 12 domain tables
-- Multi-tenant by venue: every business entity carries venue_id
-- =============================================================

-- ------------------------------------
-- ENUMS
-- ------------------------------------

create type public.venue_status as enum ('active', 'maintenance', 'closed');

create type public.venue_role as enum (
  'super_admin',
  'venue_admin',
  'manager',
  'editor',
  'staff',
  'viewer',
  'customer'
);

create type public.membership_status as enum ('active', 'inactive', 'pending');

create type public.event_status as enum ('draft', 'published', 'archived', 'cancelled');

create type public.event_visibility as enum ('public', 'private', 'unlisted');

create type public.sales_status as enum ('on_sale', 'paused', 'sold_out', 'ended');

create type public.table_type as enum ('standard', 'vip', 'booth');

create type public.table_status as enum ('available', 'occupied', 'reserved', 'cleaning');

create type public.member_type as enum ('internal', 'freelance', 'external');

create type public.booking_type as enum ('ticket', 'table', 'hybrid');

create type public.booking_status as enum (
  'pending',
  'confirmed',
  'cancelled',
  'completed',
  'no_show'
);

create type public.snapshot_type as enum ('daily', 'weekly', 'monthly', 'event');

create type public.audit_action as enum (
  'create',
  'update',
  'delete',
  'publish',
  'archive',
  'cancel',
  'login',
  'logout'
);

create type public.global_role as enum ('super_admin', 'admin');

-- ------------------------------------
-- 1. USERS
-- ------------------------------------
-- Mirrors Supabase auth.users — extended profile data only.
-- auth.uid() must match users.id for RLS to work.

create table public.users (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null unique,
  name          text not null,
  avatar_url    text,
  global_role   public.global_role,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.users is 'Extended user profile linked to Supabase auth.users';

-- ------------------------------------
-- 2. VENUES
-- ------------------------------------

create table public.venues (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  image_url     text,
  description   text,
  timezone      text not null default 'UTC',
  status        public.venue_status not null default 'active',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.venues is 'Core tenant entity — every business entity belongs to a venue';

-- ------------------------------------
-- 3. VENUE MEMBERSHIPS
-- ------------------------------------

create table public.venue_memberships (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users (id) on delete cascade,
  venue_id    uuid not null references public.venues (id) on delete cascade,
  role        public.venue_role not null default 'viewer',
  status      public.membership_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint unique_user_venue unique (user_id, venue_id)
);

comment on table public.venue_memberships is 'Links users to venues with a role — the RBAC pivot table';

-- ------------------------------------
-- 4. EVENTS
-- ------------------------------------

create table public.events (
  id            uuid primary key default gen_random_uuid(),
  venue_id      uuid not null references public.venues (id) on delete cascade,
  title         text not null,
  description   text,
  category      text,
  status        public.event_status not null default 'draft',
  visibility    public.event_visibility not null default 'public',
  date          date,
  start_time    time,
  end_time      time,
  image_url     text,
  created_by    uuid references public.users (id) on delete set null,
  updated_by    uuid references public.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.events is 'Events created by FLOW Manager, surfaced in FLOW customer app when published';

-- ------------------------------------
-- 5. EVENT TICKET TIERS
-- ------------------------------------

create table public.event_ticket_tiers (
  id                uuid primary key default gen_random_uuid(),
  event_id          uuid not null references public.events (id) on delete cascade,
  venue_id          uuid not null references public.venues (id) on delete cascade,
  name              text not null,
  price             numeric(10, 2) not null default 0,
  currency          text not null default 'EUR',
  quantity_total    integer not null default 0,
  quantity_sold     integer not null default 0,
  sales_status      public.sales_status not null default 'on_sale',
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  constraint chk_quantity check (quantity_sold <= quantity_total),
  constraint chk_price check (price >= 0)
);

comment on table public.event_ticket_tiers is 'Ticket price tiers for an event; venue_id is denormalized for RLS efficiency';

-- ------------------------------------
-- 6. EVENT TABLES
-- ------------------------------------

create table public.event_tables (
  id            uuid primary key default gen_random_uuid(),
  venue_id      uuid not null references public.venues (id) on delete cascade,
  event_id      uuid references public.events (id) on delete set null,
  table_number  text not null,
  table_type    public.table_type not null default 'standard',
  capacity      integer not null default 4,
  min_spend     numeric(10, 2),
  price         numeric(10, 2),
  status        public.table_status not null default 'available',
  pos_x         numeric(8, 2),
  pos_y         numeric(8, 2),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.event_tables is 'Physical or virtual tables; optionally assigned to an event for reservations';

-- ------------------------------------
-- 7. STAFF MEMBERS
-- ------------------------------------

create table public.staff_members (
  id            uuid primary key default gen_random_uuid(),
  venue_id      uuid not null references public.venues (id) on delete cascade,
  name          text not null,
  role_title    text,
  status        text not null default 'active',
  member_type   public.member_type not null default 'internal',
  image_url     text,
  phone         text,
  email         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.staff_members is 'Venue staff directory (PR, managers, etc.) — separate from auth users';

-- ------------------------------------
-- 8. EVENT TEMPLATES
-- ------------------------------------

create table public.event_templates (
  id              uuid primary key default gen_random_uuid(),
  venue_id        uuid not null references public.venues (id) on delete cascade,
  name            text not null,
  description     text,
  form_data_json  jsonb not null default '{}',
  created_by      uuid references public.users (id) on delete set null,
  updated_by      uuid references public.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.event_templates is 'Reusable event form templates saved by managers';

-- ------------------------------------
-- 9. TEMPLATE SECTIONS
-- ------------------------------------

create table public.template_sections (
  id            uuid primary key default gen_random_uuid(),
  template_id   uuid not null references public.event_templates (id) on delete cascade,
  venue_id      uuid not null references public.venues (id) on delete cascade,
  section_key   text not null,
  label         text not null,
  type          text not null,
  sort_order    integer not null default 0,
  config_json   jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.template_sections is 'Individual configurable sections within an event template';

-- ------------------------------------
-- 10. BOOKINGS / RESERVATIONS
-- ------------------------------------

create table public.bookings (
  id              uuid primary key default gen_random_uuid(),
  venue_id        uuid not null references public.venues (id) on delete cascade,
  event_id        uuid references public.events (id) on delete set null,
  user_id         uuid references public.users (id) on delete set null,
  booking_type    public.booking_type not null,
  status          public.booking_status not null default 'pending',
  total_amount    numeric(10, 2) not null default 0,
  currency        text not null default 'EUR',
  guest_name      text,
  guest_email     text,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.bookings is 'Ticket or table reservations — supports both registered users and walk-in guests';

-- ------------------------------------
-- 11. ANALYTICS SNAPSHOTS
-- ------------------------------------

create table public.analytics_snapshots (
  id              uuid primary key default gen_random_uuid(),
  venue_id        uuid not null references public.venues (id) on delete cascade,
  event_id        uuid references public.events (id) on delete set null,
  snapshot_type   public.snapshot_type not null,
  snapshot_date   date not null,
  payload_json    jsonb not null default '{}',
  created_at      timestamptz not null default now()
);

comment on table public.analytics_snapshots is 'Immutable point-in-time metric snapshots for analytics views';

-- ------------------------------------
-- 12. AUDIT LOGS
-- ------------------------------------

create table public.audit_logs (
  id              uuid primary key default gen_random_uuid(),
  venue_id        uuid references public.venues (id) on delete set null,
  actor_user_id   uuid references public.users (id) on delete set null,
  entity_type     text not null,
  entity_id       uuid not null,
  action          public.audit_action not null,
  before_json     jsonb,
  after_json      jsonb,
  created_at      timestamptz not null default now()
);

comment on table public.audit_logs is 'Immutable audit trail — never update or delete rows here';

-- ------------------------------------
-- AUTO-UPDATE updated_at TRIGGER
-- ------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Apply to every table with updated_at
do $$
declare
  t text;
begin
  foreach t in array array[
    'users', 'venues', 'venue_memberships', 'events',
    'event_ticket_tiers', 'event_tables', 'staff_members',
    'event_templates', 'template_sections', 'bookings'
  ]
  loop
    execute format(
      'create trigger trg_%s_updated_at
       before update on public.%s
       for each row execute function public.set_updated_at()',
      t, t
    );
  end loop;
end;
$$;
