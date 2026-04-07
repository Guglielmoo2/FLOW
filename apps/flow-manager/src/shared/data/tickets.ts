import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { TicketTier } from '../domain/types';
import type { CreateTicketTierInput, UpdateTicketTierInput } from '../domain/contracts';

const TABLE = 'event_ticket_tiers';

export const ticketService = {
  /** Get a ticket tier by id */
  async getById(id: string): Promise<TicketTier | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data ? toCamel<TicketTier>(data) : null;
  },

  /** List all ticket tiers for an event */
  async listByEvent(eventId: string): Promise<TicketTier[]> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('event_id', eventId)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    return toCamelArray<TicketTier>(data ?? []);
  },

  /** List all ticket tiers for a venue */
  async listByVenue(venueId: string): Promise<TicketTier[]> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', venueId)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    return toCamelArray<TicketTier>(data ?? []);
  },

  /** Create a ticket tier */
  async create(input: CreateTicketTierInput): Promise<TicketTier> {
    const { data, error } = await supabase
      .from(TABLE)
      .insert(toSnake(input))
      .select()
      .single();
    if (error) throw error;
    return toCamel<TicketTier>(data);
  },

  /** Update a ticket tier */
  async update(id: string, input: UpdateTicketTierInput): Promise<TicketTier> {
    const { data, error } = await supabase
      .from(TABLE)
      .update(toSnake(input))
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamel<TicketTier>(data);
  },

  /** Increment quantity sold (e.g. after a booking is confirmed) */
  async incrementSold(id: string, quantity = 1): Promise<{
    success: boolean;
    ticketTierId: string;
    quantitySold: number;
    quantityTotal: number;
    remaining: number;
    salesStatus: string;
    errorCode: string | null;
  }> {
    const { data, error } = await supabase.rpc('increment_tickets_sold', {
      p_tier_id: id,
      p_quantity: quantity,
    });
    if (error) throw error;
    // RPC with OUT params returns a single object (snake_case keys)
    const r = data as Record<string, unknown>;
    return {
      success:       Boolean(r.success),
      ticketTierId:  String(r.ticket_tier_id),
      quantitySold:  Number(r.quantity_sold),
      quantityTotal: Number(r.quantity_total),
      remaining:     Number(r.remaining),
      salesStatus:   String(r.sales_status),
      errorCode:     r.error_code != null ? String(r.error_code) : null,
    };
  },

  /** Delete a ticket tier */
  async delete(id: string): Promise<void> {
    const { error } = await supabase.from(TABLE).delete().eq('id', id);
    if (error) throw error;
  },
};
