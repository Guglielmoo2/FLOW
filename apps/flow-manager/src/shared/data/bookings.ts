import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { Booking } from '../domain/types';
import type { CreateBookingInput, ListBookingsOptions, UpdateBookingInput } from '../domain/contracts';

const TABLE = 'bookings';

export const bookingService = {
  /** Get a booking by id */
  async getById(id: string): Promise<Booking | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data ? toCamel<Booking>(data) : null;
  },

  /** List bookings for a venue */
  async listByVenue(opts: ListBookingsOptions): Promise<Booking[]> {
    let query = supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', opts.venueId)
      .order('created_at', { ascending: false });

    if (opts.eventId)     query = query.eq('event_id', opts.eventId);
    if (opts.staffId)     query = query.eq('staff_id', opts.staffId);
    if (opts.status)      query = query.eq('status', opts.status);
    if (opts.bookingType) query = query.eq('booking_type', opts.bookingType);

    const { data, error } = await query;
    if (error) throw error;
    return toCamelArray<Booking>(data ?? []);
  },

  /** Aggregate revenue and table count per staff member for a venue */
  async statsByStaff(venueId: string): Promise<Record<string, { revenue: number; tablesManaged: number }>> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('staff_id, total_amount, booking_type')
      .eq('venue_id', venueId)
      .not('staff_id', 'is', null);
    if (error) throw error;
    const result: Record<string, { revenue: number; tablesManaged: number }> = {};
    for (const row of data ?? []) {
      const sid = row.staff_id as string;
      if (!result[sid]) result[sid] = { revenue: 0, tablesManaged: 0 };
      result[sid].revenue += row.total_amount ?? 0;
      if (row.booking_type === 'table' || row.booking_type === 'hybrid') result[sid].tablesManaged++;
    }
    return result;
  },

  /** List bookings for the current authenticated user */
  async listMyBookings(): Promise<Booking[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return toCamelArray<Booking>(data ?? []);
  },

  /** Create a booking */
  async create(input: CreateBookingInput): Promise<Booking> {
    const { data, error } = await supabase
      .from(TABLE)
      .insert(toSnake(input))
      .select()
      .single();
    if (error) throw error;
    return toCamel<Booking>(data);
  },

  /** Update a booking (status changes, notes) */
  async update(id: string, input: UpdateBookingInput): Promise<Booking> {
    const { data, error } = await supabase
      .from(TABLE)
      .update(toSnake(input))
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamel<Booking>(data);
  },

  /** Confirm a booking */
  async confirm(id: string): Promise<Booking> {
    return bookingService.update(id, { status: 'confirmed' });
  },

  /** Cancel a booking */
  async cancel(id: string): Promise<Booking> {
    return bookingService.update(id, { status: 'cancelled' });
  },

  /**
   * Aggregate total revenue by booking_type for a venue.
   * Used by Analytics to build the Revenue Sources pie chart.
   * Only counts confirmed/completed bookings.
   */
  async revenueByType(venueId: string): Promise<{ ticket: number; table: number; hybrid: number }> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('booking_type, total_amount')
      .eq('venue_id', venueId)
      .in('status', ['confirmed', 'completed']);
    if (error) throw error;
    const result = { ticket: 0, table: 0, hybrid: 0 };
    for (const row of data ?? []) {
      const t = row.booking_type as 'ticket' | 'table' | 'hybrid';
      if (t in result) result[t] += Number(row.total_amount ?? 0);
    }
    return result;
  },
};
