import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { Event } from '../domain/types';
import type {
  CreateEventInput,
  ListEventsOptions,
  ListPublicEventsOptions,
  UpdateEventInput,
} from '../domain/contracts';

const TABLE = 'events';

export const eventService = {
  /** Fetch a single event by id */
  async getById(id: string): Promise<Event | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data ? toCamel<Event>(data) : null;
  },

  /**
   * List events for a venue — for FLOW Manager.
   * Returns all statuses the current user has access to (via RLS).
   */
  async listByVenue(opts: ListEventsOptions): Promise<Event[]> {
    let query = supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', opts.venueId)
      .order('date', { ascending: false });

    if (opts.status)     query = query.eq('status', opts.status);
    if (opts.visibility) query = query.eq('visibility', opts.visibility);
    if (opts.category)   query = query.eq('category', opts.category);
    if (opts.fromDate)   query = query.gte('date', opts.fromDate);
    if (opts.toDate)     query = query.lte('date', opts.toDate);

    const { data, error } = await query;
    if (error) throw error;
    return toCamelArray<Event>(data ?? []);
  },

  /**
   * List published + public events — for FLOW customer app.
   * No auth required; RLS allows anonymous reads for published+public events.
   * Joins venues(name) so the venue name is available without a second query
   * (migration 013 adds the required public-read policy on venues).
   */
  async listPublic(opts: ListPublicEventsOptions = {}): Promise<Event[]> {
    let query = supabase
      .from(TABLE)
      .select('*, venues(name)')
      .eq('status', 'published')
      .eq('visibility', 'public')
      .order('date', { ascending: true });

    if (opts.fromDate) query = query.gte('date', opts.fromDate);
    if (opts.toDate)   query = query.lte('date', opts.toDate);
    if (opts.category) query = query.eq('category', opts.category);

    const { data, error } = await query;
    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data ?? []).map((row: any) => {
      const { venues, ...rest } = row;
      const event = toCamel<Event>(rest);
      if (venues && typeof venues === 'object' && 'name' in venues) {
        event.venueName = (venues as { name: string }).name;
      }
      return event;
    });
  },

  /** Create a new event */
  async create(input: CreateEventInput): Promise<Event> {
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      ...toSnake(input),
      created_by: user?.id ?? null,
      updated_by: user?.id ?? null,
    };
    const { data, error } = await supabase
      .from(TABLE)
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    return toCamel<Event>(data);
  },

  /** Update event fields */
  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      ...toSnake(input),
      updated_by: user?.id ?? null,
    };
    const { data, error } = await supabase
      .from(TABLE)
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamel<Event>(data);
  },

  /** Publish an event (sets status to 'published') */
  async publish(id: string): Promise<Event> {
    return eventService.update(id, { status: 'published' });
  },

  /** Archive an event */
  async archive(id: string): Promise<Event> {
    return eventService.update(id, { status: 'archived' });
  },

  /** Cancel an event */
  async cancel(id: string): Promise<Event> {
    return eventService.update(id, { status: 'cancelled' });
  },

  /** Delete an event (manager/admin only, enforced by RLS) */
  async delete(id: string): Promise<void> {
    const { error } = await supabase.from(TABLE).delete().eq('id', id);
    if (error) throw error;
  },
};
