// =============================================================
// HotspotsRail — bottom horizontal rail of trending venues.
// Hidden when a venue is selected (VenueSheet takes over).
// =============================================================
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Flame, MapPin } from 'lucide-react';

import { venueService } from '@shared/data/venues';
import type { Venue } from '@shared/domain/types';

interface Props {
  onPick: (venue: Venue) => void;
}

export function HotspotsRail({ onPick }: Props) {
  const [items, setItems] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    venueService.listHotspots({ maxRows: 12 })
      .then(setItems)
      .catch((e) => console.error('[FLOW/map] hotspots fetch failed', e))
      .finally(() => setLoading(false));
  }, []);

  if (loading || items.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="absolute z-[850] pointer-events-none
                 bottom-[calc(6.5rem+env(safe-area-inset-bottom,0px))]
                 left-0 right-0
                 md:bottom-10 md:left-[460px] md:right-6"
    >
      <div className="px-5 md:px-0 mb-2 flex items-center gap-1.5 pointer-events-auto">
        <Flame size={12} className="text-[#ff9a3c]" fill="currentColor" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-white/75">
          Tendenze stanotte
        </span>
      </div>

      <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-5 md:px-0 pointer-events-auto">
        {items.map((v, i) => (
          <motion.button
            key={v.id}
            onClick={() => onPick(v)}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: i * 0.04, ease: 'easeOut' }}
            className="group flex-none flex items-center gap-2.5 pl-2 pr-3.5 py-2
                       rounded-2xl bg-[rgba(14,10,28,0.78)] backdrop-blur-xl
                       border border-white/10
                       shadow-lg shadow-black/40
                       hover:border-[#cc97ff]/40 hover:bg-[rgba(22,16,40,0.9)]
                       active:scale-[0.97] transition-all text-left"
          >
            {v.imageUrl ? (
              <img src={v.imageUrl} alt=""
                   className="w-9 h-9 rounded-xl object-cover flex-shrink-0" />
            ) : (
              <div className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center
                              bg-gradient-to-br from-[#cc97ff]/20 to-[#47007c]/30
                              border border-[#cc97ff]/20">
                <MapPin size={13} className="text-[#cc97ff]" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-white truncate max-w-[120px]">
                {v.name}
              </p>
              <p className="text-[10px] text-white/50 truncate max-w-[120px]">
                {v.category ?? v.city ?? 'Venue'}
              </p>
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
