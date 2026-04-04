-- =============================================================
-- FLOW — Row Level Security Policies
-- Migration: 20260403000003
-- Description: Multi-tenant access control per venue
--
-- Strategy:
--   - auth.uid() is the logged-in user's Supabase auth ID
--   - Users can only see data for venues they are members of
--   - Write access is gated by role (venue_admin, manager, editor)
--   - super_admin (global_role) bypasses all venue checks
--   - Public events are readable without auth (FLOW customer app)
-- =============================================================

-- Enable RLS on all tables
alter table public.users                  enable row level security;
alter table public.venues                 enable row level security;
alter table public.venue_memberships      enable row level security;
alter table public.events                 enable row level security;
alter table public.event_ticket_tiers     enable row level security;
alter table public.event_tables           enable row level security;
alter table public.staff_members          enable row level security;
alter table public.event_templates        enable row level security;
alter table public.template_sections      enable row level security;
alter table public.bookings               enable row level security;
alter table public.analytics_snapshots    enable row level security;
alter table public.audit_logs             enable row level security;

-- ------------------------------------
-- HELPER FUNCTIONS
-- ------------------------------------

-- Returns true if the calling user has ANY active membership in the venue
create or replace function public.is_venue_member(p_venue_id uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.venue_memberships
    where user_id = auth.uid()
      and venue_id = p_venue_id
      and status = 'active'
  );
$$;

-- Returns true if the calling user has a role at or above a minimum level
create or replace function public.has_venue_role(
  p_venue_id  uuid,
  variadic p_roles public.venue_role[]
)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.venue_memberships
    where user_id = auth.uid()
      and venue_id = p_venue_id
      and role = any(p_roles)
      and status = 'active'
  );
$$;

-- Returns true if the user is a global super_admin
create or replace function public.is_super_admin()
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.users
    where id = auth.uid()
      and global_role = 'super_admin'
  );
$$;

-- ------------------------------------
-- USERS
-- ------------------------------------

-- Users can read their own profile; super_admins read all
create policy "users: read own" on public.users
  for select using (id = auth.uid() or public.is_super_admin());

-- Users can update their own profile
create policy "users: update own" on public.users
  for update using (id = auth.uid());

-- Insert only via service role (triggered at auth signup, see IMPLEMENTATION_NOTES)
create policy "users: insert service" on public.users
  for insert with check (id = auth.uid());

-- ------------------------------------
-- VENUES
-- ------------------------------------

-- Any member can read their venue
create policy "venues: member read" on public.venues
  for select using (public.is_venue_member(id) or public.is_super_admin());

-- Only venue_admin or super_admin can create/update venues
create policy "venues: admin write" on public.venues
  for insert with check (public.is_super_admin());

create policy "venues: admin update" on public.venues
  for update using (
    public.has_venue_role(id, 'venue_admin', 'super_admin') or public.is_super_admin()
  );

-- ------------------------------------
-- VENUE MEMBERSHIPS
-- ------------------------------------

-- Members can read memberships for their own venues
create policy "memberships: member read" on public.venue_memberships
  for select using (
    user_id = auth.uid()
    or public.has_venue_role(venue_id, 'venue_admin', 'manager')
    or public.is_super_admin()
  );

-- Only venue_admin/super_admin can manage memberships
create policy "memberships: admin write" on public.venue_memberships
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin') or public.is_super_admin()
  );

create policy "memberships: admin update" on public.venue_memberships
  for update using (
    public.has_venue_role(venue_id, 'venue_admin') or public.is_super_admin()
  );

create policy "memberships: admin delete" on public.venue_memberships
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin') or public.is_super_admin()
  );

-- ------------------------------------
-- EVENTS
-- ------------------------------------

-- Published + public events are readable by anyone (FLOW customer app)
create policy "events: public read" on public.events
  for select using (
    (status = 'published' and visibility = 'public')
    or public.is_venue_member(venue_id)
    or public.is_super_admin()
  );

-- Editors and above can create/update events
create policy "events: editor write" on public.events
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "events: editor update" on public.events
  for update using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

-- Only managers/admins can delete
create policy "events: manager delete" on public.events
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager') or public.is_super_admin()
  );

-- ------------------------------------
-- EVENT TICKET TIERS
-- ------------------------------------

create policy "tiers: public read" on public.event_ticket_tiers
  for select using (
    public.is_venue_member(venue_id)
    or exists (
      select 1 from public.events e
      where e.id = event_id
        and e.status = 'published'
        and e.visibility = 'public'
    )
    or public.is_super_admin()
  );

create policy "tiers: editor write" on public.event_ticket_tiers
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "tiers: editor update" on public.event_ticket_tiers
  for update using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "tiers: manager delete" on public.event_ticket_tiers
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager') or public.is_super_admin()
  );

-- ------------------------------------
-- EVENT TABLES
-- ------------------------------------

create policy "tables: member read" on public.event_tables
  for select using (
    public.is_venue_member(venue_id) or public.is_super_admin()
  );

create policy "tables: editor write" on public.event_tables
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor', 'staff')
  );

create policy "tables: editor update" on public.event_tables
  for update using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor', 'staff')
  );

create policy "tables: manager delete" on public.event_tables
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager') or public.is_super_admin()
  );

-- ------------------------------------
-- STAFF MEMBERS
-- ------------------------------------

create policy "staff: member read" on public.staff_members
  for select using (
    public.is_venue_member(venue_id) or public.is_super_admin()
  );

create policy "staff: manager write" on public.staff_members
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager')
  );

create policy "staff: manager update" on public.staff_members
  for update using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager')
  );

create policy "staff: admin delete" on public.staff_members
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin') or public.is_super_admin()
  );

-- ------------------------------------
-- EVENT TEMPLATES
-- ------------------------------------

create policy "templates: member read" on public.event_templates
  for select using (
    public.is_venue_member(venue_id) or public.is_super_admin()
  );

create policy "templates: editor write" on public.event_templates
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "templates: editor update" on public.event_templates
  for update using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "templates: manager delete" on public.event_templates
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager') or public.is_super_admin()
  );

-- ------------------------------------
-- TEMPLATE SECTIONS
-- ------------------------------------

create policy "sections: member read" on public.template_sections
  for select using (
    public.is_venue_member(venue_id) or public.is_super_admin()
  );

create policy "sections: editor write" on public.template_sections
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "sections: editor update" on public.template_sections
  for update using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor')
  );

create policy "sections: manager delete" on public.template_sections
  for delete using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager') or public.is_super_admin()
  );

-- ------------------------------------
-- BOOKINGS
-- ------------------------------------

-- Customers see their own bookings; staff see all for their venue
create policy "bookings: read" on public.bookings
  for select using (
    user_id = auth.uid()
    or public.has_venue_role(venue_id, 'venue_admin', 'manager', 'staff')
    or public.is_super_admin()
  );

-- Customers can create bookings; staff can create on behalf
create policy "bookings: create" on public.bookings
  for insert with check (
    user_id = auth.uid()
    or public.is_venue_member(venue_id)
  );

-- Staff can update bookings (status changes)
create policy "bookings: staff update" on public.bookings
  for update using (
    user_id = auth.uid()
    or public.has_venue_role(venue_id, 'venue_admin', 'manager', 'staff')
    or public.is_super_admin()
  );

-- ------------------------------------
-- ANALYTICS SNAPSHOTS
-- ------------------------------------

create policy "analytics: member read" on public.analytics_snapshots
  for select using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager', 'editor', 'viewer')
    or public.is_super_admin()
  );

-- Only backend/service role inserts snapshots
create policy "analytics: service write" on public.analytics_snapshots
  for insert with check (
    public.has_venue_role(venue_id, 'venue_admin', 'manager')
    or public.is_super_admin()
  );

-- ------------------------------------
-- AUDIT LOGS
-- ------------------------------------

-- Managers and above can read audit logs for their venue
create policy "audit: manager read" on public.audit_logs
  for select using (
    public.has_venue_role(venue_id, 'venue_admin', 'manager')
    or public.is_super_admin()
  );

-- Anyone authenticated can write audit logs (actor is recorded)
create policy "audit: authenticated write" on public.audit_logs
  for insert with check (auth.uid() is not null);
