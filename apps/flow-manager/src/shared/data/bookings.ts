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
    if (opts.status)      query = query.eq('status', opts.status);
    if (opts.bookingType) query = query.eq('booking_type', opts.bookingType);

    const { data, error } = await query;
    if (error) throw error;
    return toCamelArray<Booking>(data ?? []);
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
};
