-- =============================================================
-- FLOW — Analytics: generazione automatica snapshot
-- Migration: 20260407000010
--
-- Cosa crea:
--   1. Estensione pg_cron
--   2. generate_venue_snapshot()       — aggrega metriche per venue/data/tipo
--   3. generate_all_venue_snapshots()  — itera tutti i venue attivi
--   4. Cron job daily  (02:00 UTC ogni giorno)
--   5. Cron job weekly (03:00 UTC ogni lunedì)
--
-- Rollback:
--   select cron.unschedule('flow-daily-analytics');
--   select cron.unschedule('flow-weekly-analytics');
--   drop function public.generate_all_venue_snapshots;
--   drop function public.generate_venue_snapshot;
-- =============================================================

create extension if not exists pg_cron;

-- =============================================================
-- generate_venue_snapshot
-- Aggrega metriche dal DB e inserisce una riga in analytics_snapshots.
-- Idempotente: se lo snapshot per (venue, type, date) esiste già, esce.
-- Restituisce l'id creato, o NULL se già esistente.
--
-- Payload_json fields:
--   ticketsSold       int      — biglietti venduti (da event_ticket_tiers)
--   ticketsCapacity   int      — capienza totale tier
--   ticketRevenue     numeric  — ricavo da ticket (price × sold)
--   occupancyRate     numeric  — ticketsSold / ticketsCapacity (0–1)
--   avgSpend          numeric  — spesa media per biglietto
--   totalRevenue      numeric  — bookings.total_amount confermati, fallback su ticketRevenue
--   eventsTotal       int      — tutti gli eventi del venue
--   eventsPublished   int      — eventi in stato 'published'
--   tablesTotal       int      — tavoli del venue
--   tablesOccupied    int      — tavoli con status 'occupied'
--   tableOccupancyRate numeric — tablesOccupied / tablesTotal (0–1)
--   activeStaff       int      — staff con status 'active'
--   snapshotType      text     — 'daily' | 'weekly'
--   snapshotDate      date
--   snapshotGeneratedAt timestamptz
-- =============================================================

create or replace function public.generate_venue_snapshot(
  p_venue_id  uuid,
  p_type      public.snapshot_type,
  p_date      date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id        uuid;
  v_payload   jsonb;
  v_from      date;
  v_to        date;
begin
  -- Idempotenza: salta se lo snapshot esiste già
  if exists (
    select 1
    from public.analytics_snapshots
    where venue_id      = p_venue_id
      and snapshot_type = p_type
      and snapshot_date = p_date
      and event_id      is null
  ) then
    return null;
  end if;

  -- Finestra temporale in base al tipo
  case p_type
    when 'daily' then
      v_from := p_date;
      v_to   := p_date;
    when 'weekly' then
      -- lunedì ISO della settimana (isodow: 1=Mon … 7=Sun)
      v_from := p_date - (extract(isodow from p_date)::int - 1);
      v_to   := v_from + 6;
    else
      v_from := p_date;
      v_to   := p_date;
  end case;

  -- Aggrega metriche principali da event_ticket_tiers
  select jsonb_build_object(
    'ticketsSold',       coalesce(sum(tt.quantity_sold), 0),
    'ticketsCapacity',   coalesce(sum(tt.quantity_total), 0),
    'ticketRevenue',     coalesce(sum(tt.price * tt.quantity_sold), 0),
    'occupancyRate',
      case when coalesce(sum(tt.quantity_total), 0) > 0
        then round(sum(tt.quantity_sold)::numeric / sum(tt.quantity_total)::numeric, 4)
        else 0
      end,
    'avgSpend',
      case when coalesce(sum(tt.quantity_sold), 0) > 0
        then round(sum(tt.price * tt.quantity_sold)::numeric / sum(tt.quantity_sold)::numeric, 2)
        else 0
      end,
    -- totalRevenue: usa bookings se disponibili, altrimenti ticketRevenue
    'totalRevenue',
      coalesce(
        (
          select sum(b.total_amount)
          from public.bookings b
          where b.venue_id = p_venue_id
            and b.status in ('confirmed', 'completed')
            and b.created_at::date between v_from and v_to
        ),
        sum(tt.price * tt.quantity_sold),
        0
      ),
    'eventsTotal',
      (select count(*) from public.events e where e.venue_id = p_venue_id),
    'eventsPublished',
      (select count(*) from public.events e where e.venue_id = p_venue_id and e.status = 'published'),
    'tablesTotal',
      (select count(*) from public.event_tables et where et.venue_id = p_venue_id),
    'tablesOccupied',
      (select count(*) from public.event_tables et where et.venue_id = p_venue_id and et.status = 'occupied'),
    'tableOccupancyRate',
      (
        select case when count(*) > 0
          then round(count(*) filter (where et.status = 'occupied')::numeric / count(*)::numeric, 4)
          else 0
        end
        from public.event_tables et where et.venue_id = p_venue_id
      ),
    'activeStaff',
      (select count(*) from public.staff_members sm where sm.venue_id = p_venue_id and sm.status = 'active'),
    'snapshotType',          p_type,
    'snapshotDate',          p_date,
    'snapshotGeneratedAt',   now()
  )
  into v_payload
  from public.event_ticket_tiers tt
  join public.events e on e.id = tt.event_id
  where tt.venue_id = p_venue_id;

  -- Payload di fallback per venue senza ticket tier
  if v_payload is null then
    v_payload := jsonb_build_object(
      'ticketsSold', 0, 'ticketsCapacity', 0, 'ticketRevenue', 0,
      'occupancyRate', 0, 'avgSpend', 0, 'totalRevenue', 0,
      'eventsTotal',
        (select count(*) from public.events e where e.venue_id = p_venue_id),
      'eventsPublished',
        (select count(*) from public.events e where e.venue_id = p_venue_id and e.status = 'published'),
      'tablesTotal',
        (select count(*) from public.event_tables et where et.venue_id = p_venue_id),
      'tablesOccupied',
        (select count(*) from public.event_tables et where et.venue_id = p_venue_id and et.status = 'occupied'),
      'tableOccupancyRate', 0,
      'activeStaff',
        (select count(*) from public.staff_members sm where sm.venue_id = p_venue_id and sm.status = 'active'),
      'snapshotType', p_type, 'snapshotDate', p_date, 'snapshotGeneratedAt', now()
    );
  end if;

  insert into public.analytics_snapshots (venue_id, event_id, snapshot_type, snapshot_date, payload_json)
  values (p_venue_id, null, p_type, p_date, v_payload)
  returning id into v_id;

  return v_id;
end;
$$;

comment on function public.generate_venue_snapshot is
  'Genera uno snapshot analytics per un venue. Idempotente: salta se esiste già per (venue, type, date).';

-- =============================================================
-- generate_all_venue_snapshots
-- Wrapper: itera tutti i venue attivi e chiama generate_venue_snapshot.
-- Restituisce il numero di snapshot effettivamente inseriti.
-- Uso manuale: select public.generate_all_venue_snapshots('daily', current_date);
-- =============================================================

create or replace function public.generate_all_venue_snapshots(
  p_type  public.snapshot_type,
  p_date  date default current_date - 1
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_venue   record;
  v_created int := 0;
  v_id      uuid;
begin
  for v_venue in
    select id from public.venues where status = 'active'
  loop
    v_id := public.generate_venue_snapshot(v_venue.id, p_type, p_date);
    if v_id is not null then
      v_created := v_created + 1;
    end if;
  end loop;
  return v_created;
end;
$$;

comment on function public.generate_all_venue_snapshots is
  'Genera snapshot per tutti i venue attivi. Restituisce il numero di snapshot creati (0 = già esistenti).';

-- =============================================================
-- Cron jobs
-- =============================================================

-- Rimuove eventuali job precedenti (migration rieseguibile)
select cron.unschedule(jobname)
from cron.job
where jobname in ('flow-daily-analytics', 'flow-weekly-analytics');

-- Daily: ogni giorno alle 02:00 UTC, snapshot per il giorno precedente
select cron.schedule(
  'flow-daily-analytics',
  '0 2 * * *',
  $cron$ select public.generate_all_venue_snapshots('daily', current_date - 1); $cron$
);

-- Weekly: ogni lunedì alle 03:00 UTC, snapshot per la settimana precedente
select cron.schedule(
  'flow-weekly-analytics',
  '0 3 * * 1',
  $cron$ select public.generate_all_venue_snapshots('weekly', current_date - 1); $cron$
);
