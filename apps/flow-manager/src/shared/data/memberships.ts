import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { VenueMembership, VenueMembershipWithUser } from '../domain/types';
import type { ListMembershipsOptions, UpsertMembershipInput } from '../domain/contracts';

const TABLE = 'venue_memberships';

export const membershipService = {
  /** Get the current user's membership for a specific venue */
  async getMyMembership(venueId: string): Promise<VenueMembership | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('user_id', user.id)
      .eq('venue_id', venueId)
      .eq('status', 'active')
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data ? toCamel<VenueMembership>(data) : null;
  },

  /** List all venues the current user belongs to */
  async getMyVenues(): Promise<VenueMembership[]> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('status', 'active');
    if (error) throw error;
    return toCamelArray<VenueMembership>(data ?? []);
  },

  /** List all memberships for a venue (admin/manager only, enforced by RLS) */
  async listByVenue(opts: ListMembershipsOptions): Promise<VenueMembershipWithUser[]> {
    let query = supabase
      .from(TABLE)
      .select('*, user:users(id, name, email, avatar_url)')
      .eq('venue_id', opts.venueId);

    if (opts.role) query = query.eq('role', opts.role);

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((row) => toCamel<VenueMembershipWithUser>(row));
  },

  /** Add or update a membership (upsert) */
  async upsert(input: UpsertMembershipInput): Promise<VenueMembership> {
    const { data, error } = await supabase
      .from(TABLE)
      .upsert(toSnake(input), {
        onConflict: 'user_id,venue_id',
      })
      .select()
      .single();
    if (error) throw error;
    return toCamel<VenueMembership>(data);
  },

  /** Deactivate a membership */
  async deactivate(userId: string, venueId: string): Promise<void> {
    const { error } = await supabase
      .from(TABLE)
      .update({ status: 'inactive' })
      .eq('user_id', userId)
      .eq('venue_id', venueId);
    if (error) throw error;
  },
};
