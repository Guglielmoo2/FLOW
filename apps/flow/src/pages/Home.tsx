import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, ChevronRight, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { Header } from '../components/Header';
import { eventService } from '@shared/data/events';
import type { Event } from '@shared/domain/types';
import { cn } from '../lib/utils';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(dateStr: string | null): string {
  if (!dateStr) return '';
  try { return format(parseISO(dateStr), 'd MMM', { locale: it }); }
  catch { return dateStr; }
}

function fmtTime(t: string | null): string {
  return t ? String(t).slice(0, 5) : '';
}

// ── Component ─────────────────────────────────────────────────────────────────

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    eventService.listPublic()
      .then(setEvents)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Derive categories from real event data
  const categories = [...new Set(events.map((e) => e.category).filter(Boolean))] as string[];

  // Featured: events with an image (first 5)
  const featured = events.filter((e) => e.imageUrl).slice(0, 5);

  // Trending: first 4 (any events)
  const trending = events.slice(0, 4);

  // Search results
  const searchResults = searchQuery.trim()
    ? events.filter(
        (e) =>
          e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (e.venueName ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
          (e.category ?? '').toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  return (
    <div className="min-h-screen bg-background pb-32 overflow-x-hidden">
      <Header
        title="FLOW"
        right={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="text-primary p-2 active:scale-90 transition-transform"
            >
              <Search size={22} />
            </button>
            <button className="text-primary p-2 active:scale-90 transition-transform">
              <SlidersHorizontal size={22} />
            </button>
          </div>
        }
      />

      {/* ── Search Overlay ────────────────────────────────────────────────── */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-[100] flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="relative w-full max-w-[500px] px-5 flex flex-col"
              style={{ marginTop: 'calc(4.5rem + env(safe-area-inset-top, 0px))' }}
            >
              <div className="bg-surface-container-high/95 backdrop-blur-2xl rounded-2xl px-5 py-3.5 flex items-center gap-3 border border-white/10 shadow-2xl mb-4">
                <Search size={18} className="text-on-surface-variant" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cerca eventi, venue, categoria..."
                  className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
                <button
                  onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
                  className="p-1 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={18} className="text-on-surface-variant" />
                </button>
              </div>

              <div className="max-h-[60vh] overflow-y-auto no-scrollbar bg-surface-container-high/90 backdrop-blur-2xl rounded-2xl border border-white/5 shadow-2xl">
                {searchQuery.trim() === '' ? (
                  <div className="flex flex-col items-center py-12 gap-3 text-center">
                    <Search size={40} className="text-on-surface-variant/10" />
                    <p className="text-on-surface-variant/40 text-sm italic">Inizia a digitare…</p>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="flex flex-col items-center py-12 gap-3 text-center">
                    <p className="text-on-surface-variant/40 text-sm italic">Nessun risultato per "{searchQuery}"</p>
                  </div>
                ) : (
                  <div className="p-4 space-y-2">
                    <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-3 opacity-60">
                      {searchResults.length} risultati
                    </p>
                    {searchResults.map((e) => (
                      <button
                        key={e.id}
                        onClick={() => { setSearchOpen(false); setSearchQuery(''); navigate(`/event/${e.id}`); }}
                        className="w-full flex items-center gap-4 p-2 rounded-xl hover:bg-white/5 active:scale-[0.98] transition-all text-left"
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 border border-white/5">
                          {e.imageUrl
                            ? <img src={e.imageUrl} alt="" className="w-full h-full object-cover" />
                            : <div className="w-full h-full bg-primary/10 flex items-center justify-center text-primary font-black">{e.title[0]}</div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-on-surface truncate">{e.title}</p>
                          <p className="text-[11px] text-on-surface-variant truncate">
                            {e.venueName} {e.date && `· ${fmtDate(e.date)}`}
                          </p>
                        </div>
                        <ChevronRight size={14} className="text-on-surface-variant/30 flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main className="pt-[calc(4rem+env(safe-area-inset-top,0px))]">

        {/* ── Featured Carousel — poster style ──────────────────────────── */}
        <section className="mb-10">
          <div className="px-5 mb-4 flex justify-between items-end">
            <h2 className="font-headline text-xl font-extrabold tracking-tight">In primo piano</h2>
            <button className="text-primary text-xs font-bold tracking-widest uppercase active:scale-95 transition-transform">
              Vedi tutti
            </button>
          </div>

          {loading ? (
            <div className="flex gap-5 px-5">
              {[1, 2].map((i) => (
                <div key={i} className="flex-none w-[80vw] aspect-[4/5] rounded-[32px] bg-surface-container animate-pulse" />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="px-5 py-10 text-center text-on-surface-variant/40 italic text-sm">
              Nessun evento disponibile
            </div>
          ) : (
            <div className="flex overflow-x-auto no-scrollbar gap-5 px-5">
              {featured.map((event) => (
                <motion.div
                  key={event.id}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(`/event/${event.id}`)}
                  className="flex-none w-[80vw] max-w-[340px] aspect-[4/5] relative rounded-[32px] overflow-hidden group cursor-pointer border-2 border-white/10 shadow-2xl"
                >
                  <img
                    src={event.imageUrl!}
                    alt={event.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 brightness-[0.65] contrast-[1.15]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />

                  <div className="absolute inset-0 flex flex-col justify-end p-7">
                    <div className="space-y-1 mb-4">
                      {event.category && (
                        <p className="text-primary text-[10px] font-black uppercase tracking-[0.3em] drop-shadow-[0_0_8px_rgba(204,151,255,0.8)]">
                          {event.category}
                        </p>
                      )}
                      <h3 className="font-headline text-4xl font-black text-white leading-[0.9] tracking-tighter uppercase italic drop-shadow-2xl">
                        {event.title.split(' ').map((word, i) => (
                          <span key={i} className="block">{word}</span>
                        ))}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/20 pt-4">
                      <div className="text-white">
                        <p className="text-[9px] font-bold uppercase tracking-widest opacity-60">Venue</p>
                        <p className="text-sm font-black uppercase tracking-tighter">{event.venueName ?? '—'}</p>
                      </div>
                      <div className="text-right text-white">
                        <p className="text-[9px] font-bold uppercase tracking-widest opacity-60">Start</p>
                        <p className="text-sm font-black uppercase tracking-tighter">
                          {event.startTime ? fmtTime(event.startTime) : fmtDate(event.date)}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* ── Trending ──────────────────────────────────────────────────────── */}
        {!loading && trending.length > 0 && (
          <section className="mb-10">
            <div className="px-5 mb-4">
              <h2 className="font-headline text-xl font-extrabold tracking-tight">In arrivo</h2>
            </div>
            <div className="flex overflow-x-auto no-scrollbar gap-4 px-5 pb-1">
              {trending.map((event) => (
                <motion.div
                  key={event.id}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(`/event/${event.id}`)}
                  className="flex-none w-[280px] bg-surface-container-high rounded-2xl p-4 flex gap-4 items-center cursor-pointer border border-white/5 shadow-lg"
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border border-white/10">
                    {event.imageUrl
                      ? <img src={event.imageUrl} alt="" className="w-full h-full object-cover brightness-75 contrast-[1.1]" />
                      : <div className="w-full h-full bg-primary/10 flex items-center justify-center text-3xl font-black text-primary">{event.title[0]}</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-primary text-[10px] font-bold uppercase tracking-widest">{fmtDate(event.date)}</p>
                    <h4 className="font-headline font-bold text-base leading-tight truncate mt-0.5">{event.title}</h4>
                    <p className="text-on-surface-variant text-xs truncate mt-0.5">{event.venueName}</p>
                  </div>
                  <div className="bg-primary/10 p-2 rounded-full flex-shrink-0">
                    <Sparkles size={14} className="text-primary" />
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* ── Category sections ─────────────────────────────────────────────── */}
        {!loading && categories.map((cat) => {
          const catEvents = events.filter((e) => e.category === cat);
          if (catEvents.length === 0) return null;
          return (
            <section key={cat} className="mb-10">
              <div className="px-5 mb-4 flex justify-between items-center">
                <h2 className="font-headline text-xl font-extrabold tracking-tight capitalize">{cat}</h2>
                <button className="p-2 active:scale-90 transition-transform">
                  <ChevronRight size={20} className="text-on-surface-variant" />
                </button>
              </div>
              <div className="flex overflow-x-auto no-scrollbar gap-4 px-5 pb-2">
                {catEvents.map((event) => (
                  <motion.div
                    key={event.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate(`/event/${event.id}`)}
                    className="flex-none w-44 cursor-pointer group"
                  >
                    <div className="aspect-[3/4] rounded-[24px] overflow-hidden mb-2.5 border-2 border-white/5 relative">
                      {event.imageUrl
                        ? <img src={event.imageUrl} alt="" className="w-full h-full object-cover transition-transform group-hover:scale-110 brightness-75 contrast-[1.1]" />
                        : <div className="w-full h-full bg-surface-container-high flex items-center justify-center text-4xl font-black text-primary">{event.title[0]}</div>}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-4">
                        <p className="text-[8px] font-black text-primary uppercase tracking-widest mb-1">{fmtDate(event.date)}</p>
                        <h5 className="font-headline font-black text-lg text-white leading-none uppercase tracking-tighter line-clamp-2">
                          {event.title}
                        </h5>
                      </div>
                    </div>
                    <p className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest truncate px-1">
                      {event.venueName}
                    </p>
                  </motion.div>
                ))}
              </div>
            </section>
          );
        })}

        {/* Loading skeleton */}
        {loading && (
          <div className="px-5 space-y-4 mt-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-surface-container animate-pulse" />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && events.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <span className="text-4xl">🎭</span>
            <p className="text-on-surface-variant text-sm">Nessun evento disponibile</p>
          </div>
        )}
      </main>
    </div>
  );
};
