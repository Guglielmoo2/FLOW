-- =============================================================
-- FLOW — Fix generate_venue_snapshot: calcolo data lunedì
-- Migration: 20260407000011
-- Corregge 20260407000010: cast interval→int non valido per weekly.
-- Sostituisce con sottrazione di integer direttamente da date.
-- La funzione è identica a 000010 con solo la riga v_from corretta.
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

  case p_type
    when 'daily' then
      v_from := p_date;
      v_to   := p_date;
    when 'weekly' then
      v_from := p_date - (extract(isodow from p_date)::int - 1);
      v_to   := v_from + 6;
    else
      v_from := p_date;
      v_to   := p_date;
  end case;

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
