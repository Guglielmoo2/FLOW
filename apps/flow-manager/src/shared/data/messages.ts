// =============================================================
// FLOW — Messages Service
// Gestisce conversazioni (user ↔ venue) e messaggi.
// Nessun Realtime per ora — solo CRUD via Supabase client.
// =============================================================

import { supabase, toCamel, toCamelArray } from './client';
import type { Conversation, Message } from '../domain/types';
import type { SendMessageInput, StartConversationInput } from '../domain/contracts';

// ── helpers ──────────────────────────────────────────────────────────────────

interface RawMsg {
  id: string;
  body: string;
  sender_id: string;
  read_at: string | null;
  created_at: string;
}

interface RawConversationRow {
  id: string;
  user_id: string;
  venue_id: string;
  last_message_at: string | null;
  created_at: string;
  venues: { name: string; image_url: string | null } | null;
  users: { name: string; email: string; avatar_url: string | null } | null;
  messages?: RawMsg[];
}

function mapConversation(row: RawConversationRow, currentUserId: string): Conversation {
  const msgs = row.messages ?? [];
  const sorted = [...msgs].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const lastMsg = sorted.at(-1) ?? null;
  const unreadCount = msgs.filter(
    (m) => m.read_at === null && m.sender_id !== currentUserId
  ).length;

  return {
    id: row.id,
    userId: row.user_id,
    venueId: row.venue_id,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
    // customer app: venue info
    venueName: row.venues?.name ?? undefined,
    venueImageUrl: row.venues?.image_url ?? null,
    // manager app: user info
    userName: row.users?.name ?? undefined,
    userEmail: row.users?.email ?? undefined,
    userAvatarUrl: row.users?.avatar_url ?? null,
    lastMessageBody: lastMsg?.body ?? null,
    unreadCount,
  };
}

// ── service ──────────────────────────────────────────────────────────────────

export const messagesService = {
  /**
   * List all conversations for the currently authenticated user.
   * Ordered by most recent message. Includes last message preview and unread count.
   */
  async listMyConversations(): Promise<Conversation[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('conversations')
      .select(`
        id,
        user_id,
        venue_id,
        last_message_at,
        created_at,
        venues!inner(name, image_url),
        messages(id, body, sender_id, read_at, created_at)
      `)
      .eq('user_id', user.id)
      .order('last_message_at', { ascending: false, nullsFirst: false });

    if (error) throw error;

    return (data ?? []).map((row) =>
      mapConversation(row as unknown as RawConversationRow, user.id)
    );
  },

  /**
   * Get or create a conversation between the current user and a venue.
   * Safe to call multiple times — returns existing conversation if one already exists.
   */
  async startConversation(input: StartConversationInput): Promise<Conversation> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Try to find existing first (avoids upsert race conditions with RLS)
    const { data: existing } = await supabase
      .from('conversations')
      .select(`
        id, user_id, venue_id, last_message_at, created_at,
        venues!inner(name, image_url),
        messages(id, body, sender_id, read_at, created_at)
      `)
      .eq('user_id', user.id)
      .eq('venue_id', input.venueId)
      .maybeSingle();

    if (existing) {
      return mapConversation(existing as unknown as RawConversationRow, user.id);
    }

    // Create new conversation
    const { data, error } = await supabase
      .from('conversations')
      .insert({ user_id: user.id, venue_id: input.venueId })
      .select(`
        id, user_id, venue_id, last_message_at, created_at,
        venues!inner(name, image_url)
      `)
      .single();

    if (error) throw error;

    return mapConversation(
      { ...(data as unknown as RawConversationRow), messages: [] },
      user.id
    );
  },

  /**
   * List all messages in a conversation, ordered chronologically (oldest first).
   */
  async listMessages(conversationId: string): Promise<Message[]> {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return toCamelArray<Message>(data ?? []);
  },

  /**
   * Send a message in a conversation.
   * The current authenticated user becomes the sender.
   */
  async sendMessage(input: SendMessageInput): Promise<Message> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const trimmed = input.body.trim();
    if (!trimmed) throw new Error('Message body cannot be empty');

    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: input.conversationId,
        sender_id: user.id,
        body: trimmed,
      })
      .select()
      .single();

    if (error) throw error;
    return toCamel<Message>(data);
  },

  /**
   * List all conversations for a venue (manager view).
   * Uses the venue-staff RLS policy — only accessible to staff+ of that venue.
   * Includes the customer's name/email and unread count (messages from customer not yet read).
   */
  async listVenueConversations(venueId: string): Promise<Conversation[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('conversations')
      .select(`
        id,
        user_id,
        venue_id,
        last_message_at,
        created_at,
        users!inner(name, email, avatar_url),
        messages(id, body, sender_id, read_at, created_at)
      `)
      .eq('venue_id', venueId)
      .order('last_message_at', { ascending: false, nullsFirst: false });

    if (error) throw error;

    return (data ?? []).map((row) =>
      mapConversation(row as unknown as RawConversationRow, user.id)
    );
  },

  /**
   * Mark all unread messages in a conversation as read.
   * Only marks messages NOT sent by the current user.
   */
  async markAsRead(conversationId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .neq('sender_id', user.id)
      .is('read_at', null);
  },
};
