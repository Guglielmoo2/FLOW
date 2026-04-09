import React, { useState } from 'react';
import { Search, Plus, Sparkles, MessageSquare, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';

// ── Mock data (no messaging backend yet) ─────────────────────────────────────

interface ChatItem {
  id: string;
  name: string;
  avatar: string;
  online: boolean;
  lastMessage: string;
  time: string;
  unread: boolean;
}

interface Story {
  id: string;
  name: string;
  avatar: string;
  hasStory: boolean;
}

// Static demo data — will be replaced when a messaging backend is added
const DEMO_CHATS: ChatItem[] = [
  {
    id: '1',
    name: 'Marco Bellini',
    avatar: 'https://i.pravatar.cc/150?u=marco',
    online: true,
    lastMessage: 'Ci vediamo stasera all\'Opus! 🔥',
    time: '22:14',
    unread: true,
  },
  {
    id: '2',
    name: 'Sofia Mancini',
    avatar: 'https://i.pravatar.cc/150?u=sofia',
    online: true,
    lastMessage: 'Ho prenotato il tavolo VIP, siamo a posto',
    time: '20:45',
    unread: true,
  },
  {
    id: '3',
    name: 'Luca Ricci',
    avatar: 'https://i.pravatar.cc/150?u=luca',
    online: false,
    lastMessage: 'Bellissima serata ieri sera! 🎉',
    time: 'Ieri',
    unread: false,
  },
  {
    id: '4',
    name: 'Elena Conti',
    avatar: 'https://i.pravatar.cc/150?u=elena',
    online: false,
    lastMessage: 'Il lineup di venerdì è 🔥🔥🔥',
    time: 'Lun',
    unread: false,
  },
];

const DEMO_STORIES: Story[] = [
  { id: 's1', name: 'Marco', avatar: 'https://i.pravatar.cc/150?u=marco', hasStory: true },
  { id: 's2', name: 'Sofia',  avatar: 'https://i.pravatar.cc/150?u=sofia',  hasStory: true },
  { id: 's3', name: 'Luca',   avatar: 'https://i.pravatar.cc/150?u=luca',   hasStory: false },
  { id: 's4', name: 'Elena',  avatar: 'https://i.pravatar.cc/150?u=elena',  hasStory: true },
];

// ── Component ─────────────────────────────────────────────────────────────────

export const Messages: React.FC = () => {
  const { user } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChat, setActiveChat] = useState<ChatItem | null>(null);
  const [messageInput, setMessageInput] = useState('');

  const filteredChats = DEMO_CHATS.filter((c) =>
    !searchQuery || c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const unreadCount = DEMO_CHATS.filter((c) => c.unread).length;

  // ── Mini chat view ──────────────────────────────────────────────────────────
  if (activeChat) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Chat header */}
        <header className="fixed top-0 w-full max-w-[500px] z-50 bg-surface-container-high/90 backdrop-blur-xl flex items-center gap-4 px-5 h-[calc(4rem+env(safe-area-inset-top,0px))] pt-[env(safe-area-inset-top,0px)] border-b border-white/5">
          <button
            onClick={() => setActiveChat(null)}
            className="p-2 -ml-2 rounded-full text-on-surface-variant active:scale-90 transition-transform"
          >
            ←
          </button>
          <div className="relative">
            <img src={activeChat.avatar} alt="" className="w-9 h-9 rounded-full object-cover" referrerPolicy="no-referrer" />
            {activeChat.online && (
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-surface-container-high" />
            )}
          </div>
          <div>
            <p className="font-headline font-bold text-sm text-on-surface">{activeChat.name}</p>
            <p className="text-[10px] text-on-surface-variant">{activeChat.online ? 'Online' : 'Offline'}</p>
          </div>
        </header>

        {/* Messages area */}
        <main className="flex-1 pt-[calc(4rem+env(safe-area-inset-top,0px))] pb-[calc(5rem+env(safe-area-inset-bottom,0px))] px-5 flex flex-col justify-end space-y-3">
          {/* Demo messages */}
          <div className="flex justify-start">
            <div className="max-w-[70%] px-4 py-2.5 rounded-2xl rounded-tl-sm bg-surface-container-high border border-white/5 text-sm text-on-surface">
              {activeChat.lastMessage}
            </div>
          </div>
          <div className="flex justify-end">
            <div className="max-w-[70%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-primary/20 border border-primary/20 text-sm text-primary">
              Perfetto, ci sono! 👍
            </div>
          </div>
          <p className="text-center text-[10px] text-on-surface-variant/40 italic">
            La cronologia messaggi sarà disponibile presto.
          </p>
        </main>

        {/* Input bar */}
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[500px] z-50 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-3 bg-background/90 backdrop-blur-xl border-t border-white/5">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Scrivi un messaggio..."
              className="flex-1 bg-surface-container-high border border-white/10 rounded-full px-5 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary/40 transition-colors"
            />
            <button
              onClick={() => setMessageInput('')}
              className="w-11 h-11 bg-primary rounded-full flex items-center justify-center shadow-[0_0_16px_rgba(204,151,255,0.4)] active:scale-90 transition-transform"
            >
              <Send size={16} className="text-on-primary" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Main messages list ───────────────────────────────────────────────────────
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

        {/* Stories */}
        <section className="mt-6 mb-6">
          <div className="flex gap-5 overflow-x-auto no-scrollbar px-5">
            {/* Add story button */}
            <div className="flex flex-col items-center gap-2 flex-shrink-0 cursor-pointer active:scale-95 transition-transform">
              <div className="w-[68px] h-[68px] rounded-full bg-surface-container-high flex items-center justify-center border-2 border-dashed border-outline-variant">
                <Plus size={28} className="text-primary" />
              </div>
              <span className="text-[11px] font-semibold text-on-surface-variant">Crea</span>
            </div>
            {DEMO_STORIES.map((story) => (
              <div key={story.id} className="flex flex-col items-center gap-2 flex-shrink-0 cursor-pointer active:scale-95 transition-transform">
                <div className={cn(
                  'relative p-[3px] rounded-full',
                  story.hasStory
                    ? 'bg-gradient-to-tr from-primary via-tertiary to-secondary'
                    : 'bg-outline-variant'
                )}>
                  <div className="bg-background p-[2px] rounded-full">
                    <img src={story.avatar} alt="" className="w-[60px] h-[60px] rounded-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-on-surface">{story.name}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Unread badge */}
        {unreadCount > 0 && (
          <div className="px-5 mb-4">
            <span className="text-[10px] font-black text-primary uppercase tracking-widest opacity-60">
              {unreadCount} non letti
            </span>
          </div>
        )}

        {/* Chat list */}
        <section className="px-5 space-y-1">
          {filteredChats.length === 0 ? (
            <div className="py-20 flex flex-col items-center gap-4 text-center">
              <div className="w-20 h-20 rounded-full bg-surface-container-high flex items-center justify-center">
                <MessageSquare size={36} className="text-on-surface-variant/20" />
              </div>
              <p className="text-on-surface-variant text-sm italic">Nessuna conversazione</p>
            </div>
          ) : (
            filteredChats.map((chat) => (
              <motion.button
                key={chat.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveChat(chat)}
                className="w-full flex items-center gap-4 py-3 text-left"
              >
                <div className="relative flex-shrink-0">
                  <img src={chat.avatar} alt="" className="w-14 h-14 rounded-full object-cover" referrerPolicy="no-referrer" />
                  {chat.online && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-background" />
                  )}
                </div>
                <div className="flex-1 min-w-0 border-b border-white/5 pb-3">
                  <div className="flex justify-between items-center mb-0.5">
                    <h3 className={cn(
                      'font-headline font-bold truncate',
                      chat.unread ? 'text-on-surface' : 'text-on-surface-variant'
                    )}>
                      {chat.name}
                    </h3>
                    <span className={cn(
                      'text-[11px] font-medium flex-shrink-0',
                      chat.unread ? 'text-primary' : 'text-on-surface-variant'
                    )}>
                      {chat.time}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className={cn(
                      'text-sm truncate pr-4',
                      chat.unread ? 'text-on-surface font-medium' : 'text-on-surface-variant'
                    )}>
                      {chat.lastMessage}
                    </p>
                    {chat.unread && (
                      <div className="w-2.5 h-2.5 bg-primary rounded-full shadow-[0_0_8px_rgba(204,151,255,0.6)] flex-shrink-0" />
                    )}
                  </div>
                </div>
              </motion.button>
            ))
          )}
        </section>

        {/* Coming soon note */}
        {!user && (
          <p className="text-center text-[10px] text-on-surface-variant/30 italic mt-8 px-6">
            Accedi per vedere i tuoi messaggi reali.
          </p>
        )}
      </main>

      {/* FAB — new message */}
      <button className="fixed bottom-[calc(7rem+env(safe-area-inset-bottom,0px))] right-6 z-40 w-14 h-14 bg-primary rounded-full shadow-[0_0_24px_rgba(204,151,255,0.5)] flex items-center justify-center active:scale-90 transition-transform">
        <MessageSquare size={22} className="text-on-primary" />
      </button>
    </div>
  );
};
