-- =============================================================
-- FLOW — Indexes
-- Migration: 20260403000002
-- Description: Performance indexes for all common query patterns
-- =============================================================

-- venue_memberships
create index idx_memberships_user_id   on public.venue_memberships (user_id);
create index idx_memberships_venue_id  on public.venue_memberships (venue_id);
create index idx_memberships_role      on public.venue_memberships (role);
create index idx_memberships_status    on public.venue_memberships (status);

-- events
create index idx_events_venue_id       on public.events (venue_id);
create index idx_events_status         on public.events (status);
create index idx_events_date           on public.events (date);
create index idx_events_visibility     on public.events (visibility);
create index idx_events_created_by     on public.events (created_by);

-- event_ticket_tiers
create index idx_tiers_event_id        on public.event_ticket_tiers (event_id);
create index idx_tiers_venue_id        on public.event_ticket_tiers (venue_id);
create index idx_tiers_sales_status    on public.event_ticket_tiers (sales_status);

-- event_tables
create index idx_tables_venue_id       on public.event_tables (venue_id);
create index idx_tables_event_id       on public.event_tables (event_id);
create index idx_tables_status         on public.event_tables (status);
create index idx_tables_type           on public.event_tables (table_type);

-- staff_members
create index idx_staff_venue_id        on public.staff_members (venue_id);
create index idx_staff_status          on public.staff_members (status);
create index idx_staff_member_type     on public.staff_members (member_type);

-- event_templates
create index idx_templates_venue_id    on public.event_templates (venue_id);
create index idx_templates_created_by  on public.event_templates (created_by);

-- template_sections
create index idx_sections_template_id  on public.template_sections (template_id);
create index idx_sections_venue_id     on public.template_sections (venue_id);
create index idx_sections_sort_order   on public.template_sections (sort_order);

-- bookings
create index idx_bookings_venue_id     on public.bookings (venue_id);
create index idx_bookings_event_id     on public.bookings (event_id);
create index idx_bookings_user_id      on public.bookings (user_id);
create index idx_bookings_status       on public.bookings (status);
create index idx_bookings_type         on public.bookings (booking_type);
create index idx_bookings_created_at   on public.bookings (created_at);

-- analytics_snapshots
create index idx_analytics_venue_id       on public.analytics_snapshots (venue_id);
create index idx_analytics_event_id       on public.analytics_snapshots (event_id);
create index idx_analytics_snapshot_date  on public.analytics_snapshots (snapshot_date);
create index idx_analytics_type           on public.analytics_snapshots (snapshot_type);

-- audit_logs
create index idx_audit_venue_id        on public.audit_logs (venue_id);
create index idx_audit_actor           on public.audit_logs (actor_user_id);
create index idx_audit_entity          on public.audit_logs (entity_type, entity_id);
create index idx_audit_action          on public.audit_logs (action);
create index idx_audit_created_at      on public.audit_logs (created_at);
