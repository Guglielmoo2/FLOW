-- Migration 018: add geographic coordinates to venues
-- Enables the Map page to display venue pins on the map.

alter table public.venues
  add column if not exists lat  decimal(9, 6),
  add column if not exists lng  decimal(9, 6),
  add column if not exists address text;

-- Seed coordinates for existing dev venues
update public.venues set
  lat     = 45.4568,
  lng     = 9.1778,
  address = 'Navigli, Milano'
where id = 'aaaaaaaa-0000-0000-0000-000000000001';

update public.venues set
  lat     = 45.4654,
  lng     = 9.1859,
  address = 'Centro, Milano'
where id = 'aaaaaaaa-0000-0000-0000-000000000002';

-- Rollback:
-- alter table public.venues drop column if exists lat;
-- alter table public.venues drop column if exists lng;
-- alter table public.venues drop column if exists address;
