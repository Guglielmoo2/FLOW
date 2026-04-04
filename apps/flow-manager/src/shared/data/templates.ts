import { supabase, toCamel, toCamelArray, toSnake } from './client';
import type { EventTemplate, EventTemplateWithSections, TemplateSection } from '../domain/types';
import type {
  CreateTemplateInput,
  CreateTemplateSectionInput,
  UpdateTemplateInput,
} from '../domain/contracts';

const TEMPLATES_TABLE = 'event_templates';
const SECTIONS_TABLE = 'template_sections';

export const templateService = {
  /** Get a template with all its sections */
  async getById(id: string): Promise<EventTemplateWithSections | null> {
    const { data, error } = await supabase
      .from(TEMPLATES_TABLE)
      .select('*, sections:template_sections(*)')
      .eq('id', id)
      .single();
    if (error) throw error;
    if (!data) return null;
    const template = toCamel<EventTemplate>(data);
    const sections = ((data.sections ?? []) as Record<string, unknown>[])
      .map((s) => toCamel<TemplateSection>(s))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return { ...template, sections };
  },

  /** List all templates for a venue */
  async listByVenue(venueId: string): Promise<EventTemplate[]> {
    const { data, error } = await supabase
      .from(TEMPLATES_TABLE)
      .select('*')
      .eq('venue_id', venueId)
      .order('name', { ascending: true });
    if (error) throw error;
    return toCamelArray<EventTemplate>(data ?? []);
  },

  /** Create a template */
  async create(input: CreateTemplateInput): Promise<EventTemplate> {
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      ...toSnake(input),
      created_by: user?.id ?? null,
      updated_by: user?.id ?? null,
    };
    const { data, error } = await supabase
      .from(TEMPLATES_TABLE)
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    return toCamel<EventTemplate>(data);
  },

  /** Update a template */
  async update(id: string, input: UpdateTemplateInput): Promise<EventTemplate> {
    const { data: { user } } = await supabase.auth.getUser();
    const payload = {
      ...toSnake(input),
      updated_by: user?.id ?? null,
    };
    const { data, error } = await supabase
      .from(TEMPLATES_TABLE)
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toCamel<EventTemplate>(data);
  },

  /** Delete a template and its sections (cascade handled by DB) */
  async delete(id: string): Promise<void> {
    const { error } = await supabase.from(TEMPLATES_TABLE).delete().eq('id', id);
    if (error) throw error;
  },

  // -- Sections --

  /** Add a section to a template */
  async addSection(input: CreateTemplateSectionInput): Promise<TemplateSection> {
    const { data, error } = await supabase
      .from(SECTIONS_TABLE)
      .insert(toSnake(input))
      .select()
      .single();
    if (error) throw error;
    return toCamel<TemplateSection>(data);
  },

  /** Reorder sections — pass an array of { id, sortOrder } */
  async reorderSections(updates: { id: string; sortOrder: number }[]): Promise<void> {
    const upserts = updates.map(({ id, sortOrder }) => ({ id, sort_order: sortOrder }));
    const { error } = await supabase
      .from(SECTIONS_TABLE)
      .upsert(upserts);
    if (error) throw error;
  },

  /** Delete a section */
  async deleteSection(sectionId: string): Promise<void> {
    const { error } = await supabase.from(SECTIONS_TABLE).delete().eq('id', sectionId);
    if (error) throw error;
  },
};
