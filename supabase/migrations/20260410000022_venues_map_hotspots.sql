-- Migration 022: Map page — discovery fields, indexes, bounds/hotspots RPCs.
-- Consumed by apps/flow Map page. Additive: no breaking changes.

-- ------------------------------------------------------------
-- 1. Discovery columns on venues
-- ------------------------------------------------------------
alter table public.venues
  add column if not exists category     text,
  add column if not exists city         text,
  add column if not exists country_code char(2) default 'IT',
  add column if not exists featured     boolean not null default false;

comment on column public.venues.category     is 'Free-text taxonomy: club, cocktail, rooftop, afterhours, concert, …';
comment on column public.venues.city         is 'Display city — powers city pills in the Map page.';
comment on column public.venues.country_code is 'ISO-3166-1 alpha-2.';
comment on column public.venues.featured     is 'Hand-curated promotion flag — boosts hotspots ranking and marker styling.';

-- ------------------------------------------------------------
-- 2. Indexes for bounds queries + discovery filters
--    (No PostGIS dependency — btree on lat/lng is sufficient up
--     to ~1M rows. Upgrade to GIST geography when scaling past that.)
-- ------------------------------------------------------------
create index if not exists venues_coords_idx   on public.venues (lat, lng)
  where lat is not null and lng is not null and status = 'active';

create index if not exists venues_city_idx     on public.venues (city)
  where city is not null;

create index if not exists venues_featured_idx on public.venues (featured)
  where featured = true;

-- ------------------------------------------------------------
-- 3. RPC: venues inside a bounding box (viewport query)
--    Called on every debounced map moveend from the FLOW client.
--    Anon + authenticated: honoured by RLS on select.
-- ------------------------------------------------------------
create or replace function public.venues_in_bounds(
  south    double precision,
  west     double precision,
  north    double precision,
  east     double precision,
  max_rows integer default 200
)
returns setof public.venues
language sql
stable
security invoker
set search_path = public
as $$
  select v.*
  from public.venues v
  where v.status = 'active'
    and v.lat is not null
    and v.lng is not null
    and v.lat between south and north
    and (
      case
        when west <= east then v.lng between west and east
        -- antimeridian crossing (bbox wraps the ±180° line)
        else (v.lng >= west or v.lng <= east)
      end
    )
  order by v.featured desc, v.name asc
  limit greatest(1, least(coalesce(max_rows, 200), 500));
$$;

grant execute on function public.venues_in_bounds(
  double precision, double precision, double precision, double precision, integer
) to anon, authenticated;

-- ------------------------------------------------------------
-- 4. RPC: trending hotspots (last-14d bookings + featured boost)
--    Returns a flat row — no * to avoid leaking any future col
--    that RLS on venues might not cover for anon.
-- ------------------------------------------------------------
create or replace function public.venues_hotspots(max_rows integer default 20)
returns table (
  id             uuid,
  name           text,
  slug           text,
  image_url      text,
  address        text,
  city           text,
  country_code   char(2),
  category       text,
  featured       boolean,
  lat            numeric,
  lng            numeric,
  trending_score integer
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    v.id, v.name, v.slug, v.image_url, v.address, v.city, v.country_code,
    v.category, v.featured, v.lat, v.lng,
    (coalesce(b.cnt, 0) + case when v.featured then 50 else 0 end)::int as trending_score
  from public.venues v
  left join (
    select venue_id, count(*)::int as cnt
    from public.bookings
    where created_at >= now() - interval '14 days'
      and status in ('confirmed', 'completed')
    group by venue_id
  ) b on b.venue_id = v.id
  where v.status = 'active'
    and v.lat is not null
    and v.lng is not null
  order by trending_score desc, v.name asc
  limit greatest(1, least(coalesce(max_rows, 20), 100));
$$;

grant execute on function public.venues_hotspots(integer) to anon, authenticated;

-- ------------------------------------------------------------
-- 5. Seed discovery fields for the two dev venues
-- ------------------------------------------------------------
update public.venues
  set category = 'club', city = 'Milano', country_code = 'IT', featured = true
  where id = 'aaaaaaaa-0000-0000-0000-000000000001';

update public.venues
  set category = 'cocktail', city = 'Milano', country_code = 'IT', featured = false
  where id = 'aaaaaaaa-0000-0000-0000-000000000002';

-- ------------------------------------------------------------
-- Rollback:
--   drop function if exists public.venues_hotspots(integer);
--   drop function if exists public.venues_in_bounds(
--     double precision, double precision, double precision, double precision, integer);
--   drop index if exists public.venues_featured_idx;
--   drop index if exists public.venues_city_idx;
--   drop index if exists public.venues_coords_idx;
--   alter table public.venues
--     drop column if exists featured,
--     drop column if exists country_code,
--     drop column if exists city,
--     drop column if exists category;
-- ------------------------------------------------------------
