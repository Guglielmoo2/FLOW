// =============================================================
// MapTopBar — floating search + venue count + city chip.
// =============================================================
import { motion } from 'motion/react';
import { Search, X } from 'lucide-react';

interface Props {
  search: string;
  onSearchChange: (v: string) => void;
  venueCount: number;
  city: string;
}

export function MapTopBar({ search, onSearchChange, venueCount, city }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="absolute top-0 left-0 right-0 z-[900]
                 px-5 pt-[calc(1rem+env(safe-area-inset-top,0px))]
                 md:px-6 md:pt-6
                 pointer-events-none"
    >
      <div className="flex items-center gap-2 pointer-events-auto">
        <div className="flex-1 flex items-center gap-3 h-12 px-4
                        rounded-2xl border border-white/10
                        bg-[rgba(14,10,28,0.78)] backdrop-blur-xl
                        shadow-[0_10px_40px_-10px_rgba(0,0,0,0.8)]">
          <Search size={15} className="text-white/55 flex-shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cerca venue, zona, categoria…"
            className="flex-1 bg-transparent text-[13px] text-white
                       placeholder:text-white/40 focus:outline-none"
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              aria-label="Cancella ricerca"
              className="w-6 h-6 rounded-full flex items-center justify-center
                         bg-white/10 hover:bg-white/20 text-white/70 transition-colors"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex gap-2 pointer-events-auto">
        <span className="px-3 py-1.5 rounded-full
                         bg-[#cc97ff]/15 border border-[#cc97ff]/30
                         text-[#cc97ff] text-[10px] font-bold uppercase tracking-widest
                         backdrop-blur-xl">
          {venueCount} {venueCount === 1 ? 'venue' : 'venue'}
        </span>
        <span className="px-3 py-1.5 rounded-full
                         bg-white/5 border border-white/10
                         text-white/70 text-[10px] font-bold uppercase tracking-widest
                         backdrop-blur-xl">
          {city}
        </span>
      </div>
    </motion.div>
  );
}
