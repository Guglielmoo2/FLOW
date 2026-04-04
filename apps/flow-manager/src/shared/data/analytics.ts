import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { AnalyticsSnapshot } from '../domain/types';
import type { CreateSnapshotInput, ListSnapshotsOptions } from '../domain/contracts';

const TABLE = 'analytics_snapshots';

export const analyticsService = {
  /** Get a snapshot by id */
  async getById(id: string): Promise<AnalyticsSnapshot | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data ? toCamel<AnalyticsSnapshot>(data) : null;
  },

  /** List snapshots for a venue with optional filters */
  async listByVenue(opts: ListSnapshotsOptions): Promise<AnalyticsSnapshot[]> {
    let query = supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', opts.venueId)
      .order('snapshot_date', { ascending: false });

    if (opts.eventId)      query = query.eq('event_id', opts.eventId);
    if (opts.snapshotType) query = query.eq('snapshot_type', opts.snapshotType);
    if (opts.fromDate)     query = query.gte('snapshot_date', opts.fromDate);
    if (opts.toDate)       query = query.lte('snapshot_date', opts.toDate);

    const { data, error } = await query;
    if (error) throw error;
    return toCamelArray<AnalyticsSnapshot>(data ?? []);
  },

  /** Get the most recent snapshot of a type for a venue */
  async getLatest(venueId: string, snapshotType: AnalyticsSnapshot['snapshotType']): Promise<AnalyticsSnapshot | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', venueId)
      .eq('snapshot_type', snapshotType)
      .order('snapshot_date', { ascending: false })
      .limit(1)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data ? toCamel<AnalyticsSnapshot>(data) : null;
  },

  /** Get snapshots for a specific event */
  async listByEvent(venueId: string, eventId: string): Promise<AnalyticsSnapshot[]> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', venueId)
      .eq('event_id', eventId)
      .order('snapshot_date', { ascending: false });
    if (error) throw error;
    return toCamelArray<AnalyticsSnapshot>(data ?? []);
  },

  /** Write a new analytics snapshot (immutable — no update) */
  async create(input: CreateSnapshotInput): Promise<AnalyticsSnapshot> {
    const { data, error } = await supabase
      .from(TABLE)
      .insert(toSnake(input))
      .select()
      .single();
    if (error) throw error;
    return toCamel<AnalyticsSnapshot>(data);
  },
};
