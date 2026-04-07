import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { motion } from 'motion/react';
import { Header } from '../components/Header';
import { EventCard } from '../components/EventCard';
import { eventService } from '@shared/data/events';
import { venueService } from '@shared/data/venues';
import type { Event, Venue } from '@shared/domain/types';

const CATEGORIES = ['Tutti', 'Techno', 'House', 'Commerciale', 'Esclusivo'];

export const Home: React.FC = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [venues, setVenues] = useState<Record<string, Venue>>({});
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('Tutti');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      eventService.listPublic(),
      venueService.list(),
    ])
      .then(([evs, vens]) => {
        setEvents(evs);
        const map: Record<string, Venue> = {};
        vens.forEach((v) => { map[v.id] = v; });
        setVenues(map);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = events.filter((e) => {
    const matchCat =
      activeCategory === 'Tutti' ||
      (e.category ?? '').toLowerCase().includes(activeCategory.toLowerCase());
    const matchSearch =
      !search ||
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      (venues[e.venueId]?.name ?? '').toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header
        title="FLOW"
        right={
          <button
            onClick={() => setSearchOpen((v) => !v)}
            className="p-2 rounded-full text-on-surface-variant active:scale-90 transition-transform hover:text-primary"
          >
            <Search size={22} />
          </button>
        }
      />

      <main className="pt-[calc(4rem+env(safe-area-inset-top,0px))] px-4 space-y-5">
        {/* Search bar */}
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="pt-4"
          >
            <input
              autoFocus
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca eventi o venue..."
              className="w-full bg-surface-container-high border border-white/10 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary/50 transition-all"
            />
          </motion.div>
        )}

        {/* Header text */}
        <div className="pt-4">
          <p className="text-on-surface-variant text-xs font-semibold uppercase tracking-widest mb-1">
            In arrivo
          </p>
          <h2 className="font-headline text-2xl font-black text-on-surface leading-tight">
            Scegli la tua<br />
            <span className="text-primary">notte</span>
          </h2>
        </div>

        {/* Category chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex-none px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all active:scale-95 ${
                activeCategory === cat
                  ? 'bg-primary/20 text-primary border border-primary/40 shadow-[0_0_12px_rgba(204,151,255,0.2)]'
                  : 'bg-surface-container-high text-on-surface-variant border border-white/5 hover:border-primary/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Events list */}
        {loading ? (
          <div className="space-y-4 pt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-52 rounded-2xl bg-surface-container animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center pt-16 space-y-2">
            <p className="text-3xl">🎭</p>
            <p className="text-on-surface-variant text-sm">Nessun evento trovato</p>
          </div>
        ) : (
          <div className="space-y-4 pt-1">
            {filtered.map((event, i) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <EventCard
                  event={event}
                  venueName={venues[event.venueId]?.name}
                />
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
