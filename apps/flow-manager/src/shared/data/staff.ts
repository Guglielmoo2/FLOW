import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { StaffMember } from '../domain/types';
import type { CreateStaffInput, ListStaffOptions, UpdateStaffInput } from '../domain/contracts';

const TABLE = 'staff_members';

export const staffService = {
  /** Get a staff member by id */
  async getById(id: string): Promise<StaffMember | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data ? toCamel<StaffMember>(data) : null;
  },

  /** List staff for a venue */
  async listByVenue(opts: ListStaffOptions): Promise<StaffMember[]> {
    let query = supabase
      .from(TABLE)
      .select('*')
      .eq('venue_id', opts.venueId)
      .order('name', { ascending: true });

    if (opts.memberType) query = query.eq('member_type', opts.memberType);
    if (opts.status)     query = query.eq('status', opts.status);

    const { data, error } = await query;
    if (error) throw error;
    return toCamelArray<StaffMember>(data ?? []);
  },

  /** Add a new staff member */
  async create(input: CreateStaffInput): Promise<StaffMember> {
    const { data, error } = await supabase
      .from(TABLE)
      .insert(toSnake(input))
      .select()
      .single();
    if (error) throw error;
    return toCamel<StaffMember>(data);
  },

  /** Update a staff member */
  async update(id: string, input: UpdateStaffInput): Promise<StaffMember> {
    const { data, error } = await supabase
      .from(TABLE)
      .update(toSnake(input))
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamel<StaffMember>(data);
  },

  /** Soft-delete by setting status to 'inactive' */
  async deactivate(id: string): Promise<StaffMember> {
    return staffService.update(id, { status: 'inactive' });
  },

  /** Hard delete */
  async delete(id: string): Promise<void> {
    const { error } = await supabase.from(TABLE).delete().eq('id', id);
    if (error) throw error;
  },
};
