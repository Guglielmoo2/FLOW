import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Sparkles, MessageSquare, Send, ArrowLeft, Loader2, AlertCircle, Store } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { messagesService } from '@shared/data/messages';
import { venueService } from '@shared/data/venues';
import type { Conversation, Message, Venue } from '@shared/domain/types';
import { cn } from '../lib/utils';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtTime(iso: string | null): string {
  if (!iso) return '';
  try {
    return formatDistanceToNow(parseISO(iso), { locale: it, addSuffix: false })
      .replace('circa ', '');
  } catch {
    return '';
  }
}

function getInitial(name: string | undefined): string {
  return (name ?? '?')[0].toUpperCase();
}

// ── Component ─────────────────────────────────────────────────────────────────

export const Messages: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // ── List state ──────────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // ── Chat state ──────────────────────────────────────────────────────────────
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ── New conversation modal ───────────────────────────────────────────────────
  const [newConvOpen, setNewConvOpen] = useState(false);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [venuesLoading, setVenuesLoading] = useState(false);
  const [startingConvVenueId, setStartingConvVenueId] = useState<string | null>(null);

  // ── Load conversations ───────────────────────────────────────────────────────
  const loadConversations = async () => {
    if (!user) return;
    setListLoading(true);
    setListError(null);
    try {
      const data = await messagesService.listMyConversations();
      setConversations(data);
    } catch {
      setListError('Impossibile caricare le conversazioni.');
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [user]);

  // ── Open a conversation ──────────────────────────────────────────────────────
  const openConversation = async (conv: Conversation) => {
    setActiveConv(conv);
    setChatMessages([]);
    setChatLoading(true);
    try {
      const msgs = await messagesService.listMessages(conv.id);
      setChatMessages(msgs);
      // mark as read in background
      messagesService.markAsRead(conv.id).catch(() => null);
      // update local unread counter to 0
      setConversations((prev) =>
        prev.map((c) => c.id === conv.id ? { ...c, unreadCount: 0 } : c)
      );
    } catch {
      // non-blocking: messages area will just be empty
    } finally {
      setChatLoading(false);
    }
  };

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // ── Send a message ───────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!activeConv || !messageInput.trim() || sending) return;
    const body = messageInput.trim();
    setMessageInput('');
    setSending(true);
    try {
      const msg = await messagesService.sendMessage({ conversationId: activeConv.id, body });
      setChatMessages((prev) => [...prev, msg]);
      // update last message preview in list
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? { ...c, lastMessageBody: body, lastMessageAt: msg.createdAt }
            : c
        )
      );
    } catch {
      // restore input on error
      setMessageInput(body);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── New conversation ─────────────────────────────────────────────────────────
  const openNewConvModal = async () => {
    setNewConvOpen(true);
    if (venues.length > 0) return;
    setVenuesLoading(true);
    try {
      const data = await venueService.list();
      setVenues(data.filter((v) => v.status === 'active'));
    } catch {
      // non-critical
    } finally {
      setVenuesLoading(false);
    }
  };

  const handleStartConversation = async (venueId: string) => {
    if (!user) { navigate('/login?from=/messages'); return; }
    setStartingConvVenueId(venueId);
    try {
      const conv = await messagesService.startConversation({ venueId });
      setNewConvOpen(false);
      // add to list if not already there
      setConversations((prev) => {
        if (prev.some((c) => c.id === conv.id)) return prev;
        return [conv, ...prev];
      });
      await openConversation(conv);
    } catch {
      // non-critical
    } finally {
      setStartingConvVenueId(null);
    }
  };

  // ── Derived ──────────────────────────────────────────────────────────────────
  const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount ?? 0), 0);
  const filteredConvs = searchQuery.trim()
    ? conversations.filter((c) =>
        (c.venueName ?? '').toLowerCase().includes(searchQuery.toLowerCase())
      )
    : conversations;

  // ────────────────────────────────────────────────────────────────────────────
  // ── Not logged in ────────────────────────────────────────────────────────────
  // ────────────────────────────────────────────────────────────────────────────
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-5 px-6 pb-32">
        <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
          <MessageSquare size={36} className="text-primary/40" />
        </div>
        <div className="text-center">
          <h2 className="font-headline text-xl font-black text-on-surface">Messaggi</h2>
          <p className="text-on-surface-variant text-sm mt-1">Accedi per leggere e inviare messaggi.</p>
        </div>
        <button
          onClick={() => navigate('/login?from=/messages')}
          className="px-10 py-3.5 rounded-2xl bg-primary text-on-primary font-bold text-sm uppercase tracking-widest shadow-[0_0_24px_rgba(204,151,255,0.4)] active:scale-95 transition-all"
        >
          Accedi
        </button>
      </div>
    );
  }

  // ────────────────────────────────────────────────────────────────────────────
  // ── Active chat view ─────────────────────────────────────────────────────────
  // ────────────────────────────────────────────────────────────────────────────
  if (activeConv) {
    return (
      <div className="fixed inset-0 z-[200] bg-background flex flex-col">
        {/* Chat header */}
        <header className="fixed top-0 w-full max-w-[500px] z-50 bg-surface-container-high/90 backdrop-blur-xl flex items-center gap-4 px-5 h-[calc(4rem+env(safe-area-inset-top,0px))] pt-[env(safe-area-inset-top,0px)] border-b border-white/5">
          <button
            onClick={() => setActiveConv(null)}
            className="p-2 -ml-2 rounded-full text-on-surface-variant active:scale-90 transition-transform"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="w-9 h-9 rounded-full overflow-hidden bg-primary/10 flex-shrink-0 flex items-center justify-center border border-primary/20">
            {activeConv.venueImageUrl
              ? <img src={activeConv.venueImageUrl} alt="" className="w-full h-full object-cover" />
              : <span className="font-headline font-black text-primary text-sm">
                  {getInitial(activeConv.venueName)}
                </span>
            }
          </div>
          <div className="min-w-0">
            <p className="font-headline font-bold text-sm text-on-surface truncate">
              {activeConv.venueName ?? 'Venue'}
            </p>
            <p className="text-[10px] text-on-surface-variant">Messaggia il venue</p>
          </div>
        </header>

        {/* Messages area */}
        <main className="flex-1 pt-[calc(4rem+env(safe-area-inset-top,0px))] pb-[calc(5rem+env(safe-area-inset-bottom,0px))] px-5 flex flex-col">
          {chatLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 size={28} className="text-primary animate-spin" />
            </div>
          ) : chatMessages.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center py-10">
              <div className="w-16 h-16 rounded-full bg-surface-container-high flex items-center justify-center">
                <MessageSquare size={28} className="text-on-surface-variant/20" />
              </div>
              <p className="text-on-surface-variant text-sm italic">Nessun messaggio ancora.</p>
              <p className="text-on-surface-variant/40 text-xs">Inizia la conversazione qui sotto.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-end space-y-3 py-4">
              {chatMessages.map((msg) => {
                const isOwn = msg.senderId === user.id;
                return (
                  <div key={msg.id} className={cn('flex', isOwn ? 'justify-end' : 'justify-start')}>
                    <div className={cn(
                      'max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed',
                      isOwn
                        ? 'bg-primary/20 border border-primary/20 text-primary rounded-tr-sm'
                        : 'bg-surface-container-high border border-white/5 text-on-surface rounded-tl-sm'
                    )}>
                      <p>{msg.body}</p>
                      <p className={cn(
                        'text-[9px] mt-1 opacity-50 text-right',
                        isOwn ? 'text-primary' : 'text-on-surface-variant'
                      )}>
                        {fmtTime(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Input bar */}
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[500px] z-50 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-3 bg-background/90 backdrop-blur-xl border-t border-white/5">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Scrivi un messaggio..."
              className="flex-1 bg-surface-container-high border border-white/10 rounded-full px-5 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary/40 transition-colors"
            />
            <button
              onClick={handleSend}
              disabled={!messageInput.trim() || sending}
              className="w-11 h-11 bg-primary rounded-full flex items-center justify-center shadow-[0_0_16px_rgba(204,151,255,0.4)] active:scale-90 transition-transform disabled:opacity-40"
            >
              {sending
                ? <Loader2 size={16} className="text-on-primary animate-spin" />
                : <Send size={16} className="text-on-primary" />
              }
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ────────────────────────────────────────────────────────────────────────────
  // ── Main conversations list ───────────────────────────────────────────────────
  // ────────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background pb-32">
      <Header
        title="Messaggi"
        right={
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 rounded-full text-primary active:scale-90 transition-transform"
            >
              <Search size={22} />
            </button>
            <button className="p-2 rounded-full text-primary bg-primary/10 active:scale-90 transition-transform">
              <Sparkles size={20} />
            </button>
          </div>
        }
      />

      <main className="pt-[calc(4rem+env(safe-area-inset-top,0px))]">
        {/* Search bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden px-5 pt-4"
            >
              <div className="flex items-center gap-3 bg-surface-container-high border border-white/10 rounded-2xl px-4 h-11">
                <Search size={15} className="text-on-surface-variant flex-shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cerca conversazioni..."
                  className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stories placeholder — feature Milestone B */}
        <section className="mt-6 mb-6">
          <div className="flex gap-5 overflow-x-auto no-scrollbar px-5">
            <div
              onClick={openNewConvModal}
              className="flex flex-col items-center gap-2 flex-shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <div className="w-[68px] h-[68px] rounded-full bg-surface-container-high flex items-center justify-center border-2 border-dashed border-outline-variant">
                <Plus size={28} className="text-primary" />
              </div>
              <span className="text-[11px] font-semibold text-on-surface-variant">Nuovo</span>
            </div>
          </div>
        </section>

        {/* Unread badge */}
        {totalUnread > 0 && (
          <div className="px-5 mb-4">
            <span className="text-[10px] font-black text-primary uppercase tracking-widest opacity-60">
              {totalUnread} non {totalUnread === 1 ? 'letto' : 'letti'}
            </span>
          </div>
        )}

        {/* Conversation list */}
        <section className="px-5 space-y-1">
          {listLoading ? (
            <div className="py-20 flex flex-col items-center gap-3">
              <Loader2 size={32} className="text-primary animate-spin" />
              <p className="text-on-surface-variant text-sm">Caricamento...</p>
            </div>
          ) : listError ? (
            <div className="py-20 flex flex-col items-center gap-4 text-center">
              <AlertCircle size={36} className="text-error/60" />
              <p className="text-on-surface-variant text-sm">{listError}</p>
              <button
                onClick={loadConversations}
                className="text-primary text-sm font-semibold"
              >
                Riprova
              </button>
            </div>
          ) : filteredConvs.length === 0 ? (
            <div className="py-20 flex flex-col items-center gap-4 text-center">
              <div className="w-20 h-20 rounded-full bg-surface-container-high flex items-center justify-center">
                <MessageSquare size={36} className="text-on-surface-variant/20" />
              </div>
              <p className="text-on-surface-variant text-sm italic">
                {searchQuery ? 'Nessuna conversazione trovata.' : 'Nessuna conversazione ancora.'}
              </p>
              {!searchQuery && (
                <button
                  onClick={openNewConvModal}
                  className="px-6 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest active:scale-95 transition-all"
                >
                  Inizia una chat
                </button>
              )}
            </div>
          ) : (
            filteredConvs.map((conv) => {
              const hasUnread = (conv.unreadCount ?? 0) > 0;
              return (
                <motion.button
                  key={conv.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => openConversation(conv)}
                  className="w-full flex items-center gap-4 py-3 text-left"
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0 w-14 h-14 rounded-full overflow-hidden bg-primary/10 border border-primary/20 flex items-center justify-center">
                    {conv.venueImageUrl
                      ? <img src={conv.venueImageUrl} alt="" className="w-full h-full object-cover" />
                      : <span className="font-headline font-black text-xl text-primary">
                          {getInitial(conv.venueName)}
                        </span>
                    }
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 border-b border-white/5 pb-3">
                    <div className="flex justify-between items-center mb-0.5">
                      <h3 className={cn(
                        'font-headline font-bold truncate',
                        hasUnread ? 'text-on-surface' : 'text-on-surface-variant'
                      )}>
                        {conv.venueName ?? 'Venue'}
                      </h3>
                      <span className={cn(
                        'text-[11px] font-medium flex-shrink-0',
                        hasUnread ? 'text-primary' : 'text-on-surface-variant'
                      )}>
                        {fmtTime(conv.lastMessageAt)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <p className={cn(
                        'text-sm truncate pr-4',
                        hasUnread ? 'text-on-surface font-medium' : 'text-on-surface-variant'
                      )}>
                        {conv.lastMessageBody ?? <span className="italic opacity-60">Nessun messaggio</span>}
                      </p>
                      {hasUnread && (
                        <div className="w-2.5 h-2.5 bg-primary rounded-full shadow-[0_0_8px_rgba(204,151,255,0.6)] flex-shrink-0" />
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })
          )}
        </section>
      </main>

      {/* FAB — new conversation */}
      <button
        onClick={openNewConvModal}
        className="fixed bottom-[calc(7rem+env(safe-area-inset-bottom,0px))] right-6 z-40 w-14 h-14 bg-primary rounded-full shadow-[0_0_24px_rgba(204,151,255,0.5)] flex items-center justify-center active:scale-90 transition-transform"
      >
        <MessageSquare size={22} className="text-on-primary" />
      </button>

      {/* ── New conversation modal ──────────────────────────────────────────── */}
      <AnimatePresence>
        {newConvOpen && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setNewConvOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 60 }}
              className="relative w-full max-w-[500px] bg-surface-container-high rounded-t-[2.5rem] p-6 border-t border-white/10 shadow-2xl"
              style={{ maxHeight: '70vh', overflowY: 'auto' }}
            >
              <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-6" />
              <h3 className="font-headline font-black text-xl mb-2">Nuova conversazione</h3>
              <p className="text-on-surface-variant text-sm mb-6">
                Scegli il venue con cui vuoi chattare.
              </p>

              {venuesLoading ? (
                <div className="py-10 flex justify-center">
                  <Loader2 size={28} className="text-primary animate-spin" />
                </div>
              ) : venues.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-on-surface-variant text-sm italic">Nessun venue disponibile.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {venues.map((venue) => {
                    const isStarting = startingConvVenueId === venue.id;
                    const alreadyExists = conversations.some((c) => c.venueId === venue.id);
                    return (
                      <button
                        key={venue.id}
                        onClick={() => handleStartConversation(venue.id)}
                        disabled={isStarting}
                        className="w-full flex items-center gap-4 p-3 rounded-2xl bg-surface-container-lowest/60 border border-white/5 hover:border-primary/20 active:scale-[0.98] transition-all"
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-primary/10 flex-shrink-0 flex items-center justify-center border border-primary/20">
                          {venue.imageUrl
                            ? <img src={venue.imageUrl} alt="" className="w-full h-full object-cover" />
                            : <Store size={20} className="text-primary/60" />
                          }
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="font-headline font-bold text-sm text-on-surface truncate">{venue.name}</p>
                          {venue.address && (
                            <p className="text-[11px] text-on-surface-variant truncate">{venue.address}</p>
                          )}
                          {alreadyExists && (
                            <p className="text-[10px] text-primary/60 font-bold uppercase tracking-widest mt-0.5">
                              Conversazione esistente
                            </p>
                          )}
                        </div>
                        {isStarting && <Loader2 size={16} className="text-primary animate-spin flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
