// =============================================================
// MapControls — premium floating control stack (right rail).
// =============================================================
import type { ReactNode } from 'react';
import { Compass, Globe, Loader2, Minus, Navigation, Plus } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  bearing: number;
  locating: boolean;
  onZoomIn:       () => void;
  onZoomOut:      () => void;
  onResetBearing: () => void;
  onToggleGlobe:  () => void;
  onLocate:       () => void;
}

export function MapControls({
  bearing, locating,
  onZoomIn, onZoomOut, onResetBearing, onToggleGlobe, onLocate,
}: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut', delay: 0.1 }}
      className="absolute right-5 top-1/2 -translate-y-1/2 z-[900] flex flex-col gap-2.5"
    >
      <CtrlBtn onClick={onZoomIn} aria="Zoom in">
        <Plus size={17} strokeWidth={2.2} />
      </CtrlBtn>
      <CtrlBtn onClick={onZoomOut} aria="Zoom out">
        <Minus size={17} strokeWidth={2.2} />
      </CtrlBtn>

      <div className="h-px bg-white/10 mx-2" />

      <CtrlBtn onClick={onResetBearing} aria="Reset orientation">
        <Compass size={16} style={{ transform: `rotate(${-bearing}deg)`, transition: 'transform 200ms ease' }} />
      </CtrlBtn>
      <CtrlBtn onClick={onToggleGlobe} aria="Toggle globe projection">
        <Globe size={16} />
      </CtrlBtn>

      <div className="h-px bg-white/10 mx-2" />

      <button
        onClick={onLocate}
        disabled={locating}
        aria-label="Locate me"
        className="w-11 h-11 rounded-2xl flex items-center justify-center
                   bg-gradient-to-br from-[#cc97ff] to-[#a855f7]
                   shadow-[0_0_22px_rgba(204,151,255,0.55)]
                   active:scale-90 transition-transform disabled:opacity-60"
      >
        {locating
          ? <Loader2 size={16} className="text-white animate-spin" />
          : <Navigation size={15} className="text-white" fill="currentColor" />}
      </button>
    </motion.div>
  );
}

function CtrlBtn({
  children, onClick, aria,
}: { children: ReactNode; onClick: () => void; aria: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={aria}
      className="w-11 h-11 rounded-2xl flex items-center justify-center
                 bg-[rgba(16,14,28,0.7)] backdrop-blur-xl
                 border border-white/10 text-white/90
                 shadow-lg shadow-black/40
                 hover:bg-[rgba(24,20,42,0.85)] hover:border-white/20
                 active:scale-90 transition-all"
    >
      {children}
    </button>
  );
}
