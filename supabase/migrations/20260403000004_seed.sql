-- =============================================================
-- FLOW — Seed Data
-- Migration: 20260403000004
-- Description: Development seed — 2 venues, 3 users, events,
--              tables, staff, template with sections
--
-- NOTE: Auth users must be created via Supabase dashboard or
--       `supabase auth admin create-user` before running this seed.
--       Replace the UUIDs below with real auth.users IDs after creation.
--       These UUIDs are placeholders for local development.
-- =============================================================

-- ------------------------------------
-- USERS (profile rows — auth entries must exist first)
-- ------------------------------------

insert into public.users (id, email, name, avatar_url, global_role) values
  (
    '00000000-0000-0000-0000-000000000001',
    'alice@flow.app',
    'Alice Rossi',
    'https://i.pravatar.cc/150?u=alice',
    'super_admin'
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'bob@flow.app',
    'Bob Ferraro',
    'https://i.pravatar.cc/150?u=bob',
    null
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    'carol@flow.app',
    'Carol Esposito',
    'https://i.pravatar.cc/150?u=carol',
    null
  )
on conflict (id) do nothing;

-- ------------------------------------
-- VENUES
-- ------------------------------------

insert into public.venues (id, name, slug, image_url, description, timezone, status) values
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Opus Club',
    'opus-club',
    'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?w=800',
    'Milan''s premier nightclub and event space in the heart of Navigli.',
    'Europe/Rome',
    'active'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    'Skyline Terrace',
    'skyline-terrace',
    'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800',
    'Rooftop venue with panoramic views over the city.',
    'Europe/Rome',
    'active'
  )
on conflict (id) do nothing;

-- ------------------------------------
-- VENUE MEMBERSHIPS
-- ------------------------------------

insert into public.venue_memberships (user_id, venue_id, role, status) values
  -- Alice: venue_admin for both
  ('00000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'venue_admin', 'active'),
  ('00000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002', 'venue_admin', 'active'),
  -- Bob: manager at Opus Club only
  ('00000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'manager', 'active'),
  -- Carol: editor at Skyline Terrace only
  ('00000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000002', 'editor', 'active')
on conflict (user_id, venue_id) do nothing;

-- ------------------------------------
-- EVENTS (Opus Club)
-- ------------------------------------

insert into public.events (id, venue_id, title, description, category, status, visibility, date, start_time, end_time, image_url, created_by) values
  (
    'bbbbbbbb-0000-0000-0000-000000000001',
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Neon Nights',
    'An immersive electronic music night with laser shows and top DJs.',
    'Electronic',
    'published',
    'public',
    '2026-04-12',
    '23:00',
    '05:00',
    'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
    '00000000-0000-0000-0000-000000000002'
  ),
  (
    'bbbbbbbb-0000-0000-0000-000000000002',
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Midnight Masquerade',
    'A masked ball for VIPs — cocktails, live jazz, and exclusive table service.',
    'VIP',
    'draft',
    'private',
    '2026-04-26',
    '21:00',
    '03:00',
    'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=800',
    '00000000-0000-0000-0000-000000000001'
  )
on conflict (id) do nothing;

-- Events (Skyline Terrace)
insert into public.events (id, venue_id, title, description, category, status, visibility, date, start_time, end_time, image_url, created_by) values
  (
    'bbbbbbbb-0000-0000-0000-000000000003',
    'aaaaaaaa-0000-0000-0000-000000000002',
    'Rooftop Jazz & Cocktails',
    'Sunset jazz sessions with artisan cocktails and city views.',
    'Jazz',
    'published',
    'public',
    '2026-04-19',
    '19:00',
    '00:00',
    'https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=800',
    '00000000-0000-0000-0000-000000000003'
  )
on conflict (id) do nothing;

-- ------------------------------------
-- TICKET TIERS
-- ------------------------------------

insert into public.event_ticket_tiers (event_id, venue_id, name, price, currency, quantity_total, quantity_sold, sales_status, sort_order) values
  -- Neon Nights
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Early Bird',   15.00, 'EUR', 200, 187, 'sold_out', 1),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'General',      25.00, 'EUR', 500, 312, 'on_sale',  2),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'VIP',          75.00, 'EUR',  50,  18, 'on_sale',  3),
  -- Rooftop Jazz
  ('bbbbbbbb-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000002', 'Standard',     35.00, 'EUR', 120,  44, 'on_sale',  1),
  ('bbbbbbbb-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000002', 'Premium',      65.00, 'EUR',  40,   9, 'on_sale',  2)
on conflict do nothing;

-- ------------------------------------
-- EVENT TABLES (Opus Club)
-- ------------------------------------

insert into public.event_tables (venue_id, event_id, table_number, table_type, capacity, min_spend, price, status, pos_x, pos_y) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T1',  'vip',      6,  500.00, 150.00, 'reserved',  100, 150),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T2',  'standard', 4,  200.00,  80.00, 'available', 220, 150),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T3',  'standard', 4,  200.00,  80.00, 'occupied',  340, 150),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T4',  'booth',    8,  800.00, 200.00, 'available', 460, 150),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T5',  'vip',      6,  500.00, 150.00, 'available', 100, 280),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T6',  'standard', 4,  200.00,  80.00, 'cleaning',  220, 280),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T7',  'standard', 4,  200.00,  80.00, 'occupied',  340, 280),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T8',  'booth',    8,  800.00, 200.00, 'reserved',  460, 280),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'T9',  'vip',      6,  500.00, 150.00, 'available', 280, 380)
on conflict do nothing;

-- ------------------------------------
-- STAFF MEMBERS (Opus Club)
-- ------------------------------------

insert into public.staff_members (venue_id, name, role_title, status, member_type, image_url) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Marco Bellini',   'PR Manager',     'active', 'internal',  'https://i.pravatar.cc/150?u=marco'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Sofia Mancini',   'PR Executive',   'active', 'internal',  'https://i.pravatar.cc/150?u=sofia'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Luca Ricci',      'PR Executive',   'active', 'freelance', 'https://i.pravatar.cc/150?u=luca'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Elena Conti',     'Floor Manager',  'active', 'internal',  'https://i.pravatar.cc/150?u=elena'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Davide Romano',   'PR Executive',   'active', 'freelance', 'https://i.pravatar.cc/150?u=davide'),
  -- Skyline Terrace
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Giulia Ferrari',  'Event Manager',  'active', 'internal',  'https://i.pravatar.cc/150?u=giulia'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Andrea Marino',   'Bar Manager',    'active', 'internal',  'https://i.pravatar.cc/150?u=andrea')
on conflict do nothing;

-- ------------------------------------
-- EVENT TEMPLATE (Opus Club)
-- ------------------------------------

insert into public.event_templates (id, venue_id, name, description, form_data_json, created_by) values
  (
    'cccccccc-0000-0000-0000-000000000001',
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Standard Club Night',
    'Default template for club nights at Opus. Includes all standard sections.',
    '{"defaultCategory": "Electronic", "defaultVisibility": "public", "defaultStartTime": "23:00"}',
    '00000000-0000-0000-0000-000000000001'
  )
on conflict (id) do nothing;

-- Template sections
insert into public.template_sections (template_id, venue_id, section_key, label, type, sort_order, config_json) values
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'hero_banner',  'Hero Banner',     'banner',      1, '{"aspectRatio": "16:9", "required": true}'),
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'lineup',       'Artist Lineup',   'collection',  2, '{"itemType": "artist", "maxItems": 10}'),
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'description',  'Event Details',   'text',        3, '{"richText": true, "maxLength": 2000}'),
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'tickets',      'Ticket Tiers',    'collection',  4, '{"itemType": "ticket", "required": true}'),
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'tables',       'Table Layout',    'layout',      5, '{"showFloorPlan": true}'),
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'staff',        'Staff on Duty',   'collection',  6, '{"itemType": "staff"}')
on conflict do nothing;

-- ------------------------------------
-- ANALYTICS SNAPSHOT (example)
-- ------------------------------------

insert into public.analytics_snapshots (venue_id, event_id, snapshot_type, snapshot_date, payload_json) values
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'bbbbbbbb-0000-0000-0000-000000000001',
    'event',
    '2026-04-12',
    '{
      "totalRevenue": 14250,
      "ticketsSold": 517,
      "occupancyRate": 0.89,
      "avgSpend": 64.50,
      "topTableRevenue": "T1",
      "prRevenueShare": 0.65
    }'
  )
on conflict do nothing;
