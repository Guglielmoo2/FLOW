import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { Venue } from '../domain/types';
import type { CreateVenueInput, ListVenuesOptions, UpdateVenueInput } from '../domain/contracts';

const TABLE = 'venues';

export const venueService = {
  /** Fetch a single venue by id */
  async getById(id: string): Promise<Venue | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data ? toCamel<Venue>(data) : null;
  },

  /** Fetch a single venue by slug */
  async getBySlug(slug: string): Promise<Venue | null> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('slug', slug)
      .single();
    if (error) throw error;
    return data ? toCamel<Venue>(data) : null;
  },

  /** List all venues the current user has access to (filtered by RLS) */
  async list(opts: ListVenuesOptions = {}): Promise<Venue[]> {
    let query = supabase.from(TABLE).select('*').order('name', { ascending: true });
    if (opts.status) query = query.eq('status', opts.status);
    const { data, error } = await query;
    if (error) throw error;
    return toCamelArray<Venue>(data ?? []);
  },

  /** Create a new venue (super_admin only — enforced by RLS) */
  async create(input: CreateVenueInput): Promise<Venue> {
    const { data, error } = await supabase
      .from(TABLE)
      .insert(toSnake(input))
      .select()
      .single();
    if (error) throw error;
    return toCamel<Venue>(data);
  },

  /** Update a venue */
  async update(id: string, input: UpdateVenueInput): Promise<Venue> {
    const { data, error } = await supabase
      .from(TABLE)
      .update(toSnake(input))
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamel<Venue>(data);
  },
};
