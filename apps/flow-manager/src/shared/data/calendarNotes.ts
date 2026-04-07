import { supabase } from './client';

const TABLE = 'calendar_notes';

export interface CalendarNote {
  id: string;
  venueId: string;
  noteDate: string;   // 'yyyy-MM-dd'
  body: string;
  updatedAt: string;
}

export const calendarNotesService = {
  /** Load all notes for a venue in a date range */
  async listByVenue(venueId: string, from: string, to: string): Promise<CalendarNote[]> {
    const { data, error } = await supabase
      .from(TABLE)
      .select('id, venue_id, note_date, body, updated_at')
      .eq('venue_id', venueId)
      .gte('note_date', from)
      .lte('note_date', to)
      .order('note_date');
    if (error) throw error;
    return (data ?? []).map(r => ({
      id:        r.id,
      venueId:   r.venue_id,
      noteDate:  r.note_date,
      body:      r.body,
      updatedAt: r.updated_at,
    }));
  },

  /** Upsert a note for a given day. Empty body deletes the row. */
  async upsert(venueId: string, noteDate: string, body: string): Promise<void> {
    if (!body.trim()) {
      // Delete if empty
      await supabase
        .from(TABLE)
        .delete()
        .eq('venue_id', venueId)
        .eq('note_date', noteDate);
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from(TABLE)
      .upsert(
        {
          venue_id:   venueId,
          note_date:  noteDate,
          body:       body.trim(),
          updated_by: user?.id ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'venue_id,note_date' }
      );
    if (error) throw error;
  },
};
