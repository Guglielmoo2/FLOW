import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { EventTable } from '../domain/types';
import type { CreateTableInput, ListTablesOptions, UpdateTableInput } from '../domain/contracts';

const TABLE = 'event_tables';

export const tableService = {
  /** Get a single table by id */
  async getById(id: string): Promise<EventTable | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data ? toCamel<EventTable>(data) : null;
  },

  /** List tables for a venue, optionally scoped to an event */
  async listByVenue(opts: ListTablesOptions): Promise<EventTable[]> {
    let query = supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', opts.venueId)
      .order('table_number', { ascending: true });

    if (opts.eventId)   query = query.eq('event_id', opts.eventId);
    if (opts.status)    query = query.eq('status', opts.status);
    if (opts.tableType) query = query.eq('table_type', opts.tableType);

    const { data, error } = await query;
    if (error) throw error;
    return toCamelArray<EventTable>(data ?? []);
  },

  /** Create a table */
  async create(input: CreateTableInput): Promise<EventTable> {
    const { data, error } = await supabase
      .from(TABLE)
      .insert(toSnake(input))
      .select()
      .single();
    if (error) throw error;
    return toCamel<EventTable>(data);
  },

  /** Update a table (status, position, assignment, etc.) */
  async update(id: string, input: UpdateTableInput): Promise<EventTable> {
    const { data, error } = await supabase
      .from(TABLE)
      .update(toSnake(input))
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamel<EventTable>(data);
  },

  /** Shorthand: change table status only */
  async setStatus(id: string, status: EventTable['status']): Promise<EventTable> {
    return tableService.update(id, { status });
  },

  /** Delete a table */
  async delete(id: string): Promise<void> {
    const { error } = await supabase.from(TABLE).delete().eq('id', id);
    if (error) throw error;
  },
};
