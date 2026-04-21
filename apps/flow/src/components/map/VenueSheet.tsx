// =============================================================
// VenueSheet — premium detail surface for a selected venue.
// Mobile: drag-dismissable bottom sheet.
// Desktop (≥ md): floating glass card anchored left.
// =============================================================
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { Calendar, ChevronRight, Clock, MapPin, Sparkles, Star, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { eventService } from '@shared/data/events';
import type { Event, Venue } from '@shared/domain/types';

interface Props {
  venue: Venue | null;
  onClose: () => void;
}

export function VenueSheet({ venue, onClose }: Props) {
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  useEffect(() => {
    if (!venue) { setEvents([]); return; }
    setLoadingEvents(true);
    eventService
      .listPublic({ fromDate: new Date().toISOString().slice(0, 10) })
      .then((rows) => setEvents(rows.filter((e) => e.venueId === venue.id).slice(0, 3)))
      .catch((e) => console.error('[FLOW/map] events fetch failed', e))
      .finally(() => setLoadingEvents(false));
  }, [venue?.id]);

  const openLabel = useMemo(() => (venue?.featured ? 'In tendenza' : 'Aperto ora'), [venue]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) onClose();
  };

  return (
    <AnimatePresence>
      {venue && (
        <>
          {/* Backdrop — subtle, does not fully dim the map */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 z-[950] bg-gradient-to-t from-black/45 via-black/10 to-transparent pointer-events-auto"
          />

          {/* Sheet */}
          <motion.div
            key="sheet"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.25}
            onDragEnd={handleDragEnd}
            className="absolute z-[960] pointer-events-auto
                       bottom-[calc(6.5rem+env(safe-area-inset-bottom,0px))]
                       left-4 right-4
                       md:bottom-10 md:left-6 md:right-auto md:w-[420px]"
          >
            <div className="relative overflow-hidden rounded-[28px]
                            bg-[rgba(14,10,28,0.82)] backdrop-blur-2xl
                            border border-white/10
                            shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),_0_0_0_1px_rgba(204,151,255,0.08)]">
              {/* Drag handle — mobile only */}
              <div className="md:hidden flex justify-center pt-2.5">
                <span className="w-10 h-1 rounded-full bg-white/20" />
              </div>

              {/* Hero */}
              <div className="relative h-44 md:h-52">
                {venue.imageUrl ? (
                  <img src={venue.imageUrl} alt={venue.name}
                       className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#2d0a52] via-[#47007c] to-[#1a0b2e]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e0a1c] via-[#0e0a1c]/40 to-transparent" />

                {/* Close */}
                <button
                  onClick={onClose}
                  aria-label="Chiudi"
                  className="absolute top-3 right-3 w-9 h-9 rounded-full
                             bg-black/45 backdrop-blur-md border border-white/10
                             flex items-center justify-center text-white/80
                             active:scale-90 transition-transform"
                >
                  <X size={15} />
                </button>

                {/* Pills */}
                <div className="absolute top-3 left-3 flex gap-1.5">
                  {venue.featured && (
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-full
                                     bg-gradient-to-r from-[#ffd37a] to-[#ff9a3c]
                                     text-[10px] font-bold uppercase tracking-widest text-black">
                      <Sparkles size={10} strokeWidth={2.5} /> Featured
                    </span>
                  )}
                  {venue.category && (
                    <span className="px-2.5 py-1 rounded-full
                                     bg-white/10 backdrop-blur-md border border-white/15
                                     text-[10px] font-bold uppercase tracking-widest text-white/85">
                      {venue.category}
                    </span>
                  )}
                </div>

                {/* Title overlay */}
                <div className="absolute bottom-3 left-4 right-4">
                  <h3 className="text-[22px] leading-tight font-bold text-white font-headline">
                    {venue.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1 text-white/65 text-xs">
                    <MapPin size={11} />
                    <span className="truncate">{venue.address ?? venue.city ?? ''}</span>
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="px-4 pt-3 pb-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="flex items-center gap-1 text-[11px] font-bold text-[#cc97ff]">
                    <Star size={10} fill="currentColor" /> {openLabel}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-white/20" />
                  <span className="text-[11px] text-white/50">{venue.city ?? 'Milano'}</span>
                </div>

                {/* Upcoming events */}
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                      Prossimi eventi
                    </span>
                    {events.length > 0 && (
                      <button
                        onClick={() => navigate(`/?venue=${venue.id}`)}
                        className="text-[10px] font-bold text-[#cc97ff] hover:text-white transition-colors"
                      >
                        Vedi tutti →
                      </button>
                    )}
                  </div>

                  {loadingEvents && (
                    <div className="h-12 rounded-xl bg-white/[0.03] animate-pulse" />
                  )}
                  {!loadingEvents && events.length === 0 && (
                    <div className="text-[12px] text-white/45 py-2">Nessun evento in programma</div>
                  )}
                  {!loadingEvents && events.map((e) => (
                    <button
                      key={e.id}
                      onClick={() => navigate(`/event/${e.id}`)}
                      className="w-full flex items-center gap-3 py-2 px-2 -mx-2 rounded-xl
                                 hover:bg-white/[0.04] active:scale-[0.99]
                                 transition-all text-left"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#cc97ff]/10 border border-[#cc97ff]/20
                                      flex items-center justify-center flex-shrink-0">
                        <Calendar size={13} className="text-[#cc97ff]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-white truncate">{e.title}</p>
                        <p className="text-[11px] text-white/50 flex items-center gap-1">
                          <Clock size={9} />
                          {e.date}{e.startTime ? ` · ${e.startTime.slice(0, 5)}` : ''}
                        </p>
                      </div>
                      <ChevronRight size={14} className="text-white/30 flex-shrink-0" />
                    </button>
                  ))}
                </div>

                {/* Primary CTA */}
                <button
                  onClick={() => navigate(`/?venue=${venue.id}`)}
                  className="w-full h-11 rounded-2xl
                             bg-gradient-to-r from-[#cc97ff] to-[#a855f7]
                             text-white font-bold text-sm
                             shadow-[0_8px_24px_-4px_rgba(168,85,247,0.55)]
                             active:scale-[0.98] transition-transform"
                >
                  Scopri venue
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
