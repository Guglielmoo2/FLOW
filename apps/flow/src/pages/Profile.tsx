import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, Plus, Grid, LogOut, Trophy, Star, Gift, X, Camera, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { bookingService } from '@shared/data/bookings';
import { uploadAvatar } from '../lib/avatar';
import { cn } from '../lib/utils';

export const Profile: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [bookingCount, setBookingCount] = useState(0);
  const [showPointsModal, setShowPointsModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'Grid' | 'Saved'>('Grid');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarClick = () => {
    if (uploading) return;
    setUploadError(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Reset input so the same file can be re-selected after an error
    e.target.value = '';
    setUploading(true);
    setUploadError(null);
    try {
      await uploadAvatar(file);
      // AuthContext refreshes automatically via onAuthStateChange USER_UPDATED
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Errore durante il caricamento.');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    bookingService.listMyBookings()
      .then((bks) => setBookingCount(bks.filter((b) => b.status !== 'cancelled').length))
      .catch(console.error);
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  // Not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-5 px-6 pb-32">
        <div className="w-28 h-28 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center shadow-[0_0_40px_rgba(204,151,255,0.15)]">
          <Plus size={40} className="text-on-surface-variant/30" />
        </div>
        <div className="text-center">
          <h2 className="font-headline text-2xl font-black text-on-surface">Il tuo Profilo</h2>
          <p className="text-on-surface-variant text-sm mt-1">Accedi per vedere il tuo profilo</p>
        </div>
        <button
          onClick={() => navigate('/login?from=/profile')}
          className="px-10 py-3.5 rounded-2xl bg-primary text-on-primary font-bold text-sm uppercase tracking-widest shadow-[0_0_24px_rgba(204,151,255,0.4)] active:scale-95 transition-all"
        >
          Accedi
        </button>
      </div>
    );
  }

  const displayName = user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'Utente';
  const username = `@${displayName.toLowerCase().replace(/\s+/g, '')}`;
  const avatarUrl = user.user_metadata?.avatar_url as string | undefined;

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Custom header — no title, icons on both sides */}
      <header className="fixed top-0 w-full max-w-[500px] z-50 bg-transparent backdrop-blur-xl flex justify-between items-center px-5 h-[calc(4rem+env(safe-area-inset-top,0px))] pt-[env(safe-area-inset-top,0px)]">
        <button className="w-10 h-10 flex items-center justify-center rounded-full bg-primary/20 text-primary border border-primary/30 active:scale-90 transition-transform">
          <Plus size={22} />
        </button>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container-high/80 border border-white/10 text-on-surface-variant text-xs font-bold uppercase tracking-widest active:scale-90 transition-transform"
        >
          <LogOut size={14} />
          Esci
        </button>
      </header>

      {/* Hero section */}
      <section className="relative pt-24 pb-10 px-5 flex flex-col items-center overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[70%] h-[60%] bg-primary/8 blur-[100px] rounded-full pointer-events-none" />

        {/* Avatar — tappable per cambiare foto */}
        <div className="relative z-10 mb-4">
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleFileChange}
            disabled={uploading}
          />

          <button
            onClick={handleAvatarClick}
            disabled={uploading}
            className="relative block rounded-full active:scale-95 transition-transform disabled:opacity-70"
            aria-label="Cambia foto profilo"
          >
            <div className="w-36 h-36 rounded-full p-[3px] bg-gradient-to-tr from-primary via-tertiary to-secondary shadow-[0_0_40px_rgba(204,151,255,0.25)]">
              <div className="w-full h-full rounded-full border-4 border-background overflow-hidden bg-surface-container-high flex items-center justify-center">
                {avatarUrl
                  ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  : <span className="font-headline text-5xl font-black text-primary/60">{displayName[0].toUpperCase()}</span>}
              </div>
            </div>

            {/* Camera overlay */}
            <div className={cn(
              'absolute inset-0 rounded-full flex items-center justify-center transition-opacity',
              uploading ? 'opacity-100' : 'opacity-0 hover:opacity-100'
            )}>
              <div className="absolute inset-0 rounded-full bg-black/50 backdrop-blur-[2px]" />
              {uploading
                ? <Loader2 size={32} className="relative text-white animate-spin" />
                : <Camera size={28} className="relative text-white" />}
            </div>
          </button>

          {/* "Cambia foto" label sotto l'avatar — solo se non ha ancora una foto */}
          {!avatarUrl && !uploading && (
            <p className="text-[11px] text-primary font-semibold text-center mt-2">
              Carica foto
            </p>
          )}
        </div>

        {/* Upload error */}
        <AnimatePresence>
          {uploadError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="z-10 flex items-center gap-2 px-4 py-2 rounded-xl bg-error/15 border border-error/25 text-error text-xs font-medium mb-2 max-w-xs"
            >
              <span className="flex-1">{uploadError}</span>
              <button onClick={() => setUploadError(null)} className="flex-shrink-0 opacity-60 hover:opacity-100">
                <X size={12} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Name */}
        <div className="text-center z-10 mb-8">
          <h2 className="text-3xl font-extrabold font-headline tracking-tight text-white drop-shadow-[0_0_10px_rgba(204,151,255,0.4)]">
            {displayName}
          </h2>
          <p className="text-on-surface-variant font-medium mt-1 text-sm">{username}</p>
        </div>

        {/* Stats card */}
        <div className="z-10 w-full max-w-sm bg-surface-container-high/60 backdrop-blur-xl rounded-[2rem] p-5 flex justify-around items-center border border-white/5 shadow-2xl">
          <div className="text-center">
            <span className="block text-2xl font-bold font-headline text-primary">0</span>
            <span className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">Followers</span>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div className="text-center">
            <span className="block text-2xl font-bold font-headline text-secondary">{bookingCount}</span>
            <span className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">Events</span>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <button
            onClick={() => setShowPointsModal(true)}
            className="text-center active:scale-95 transition-transform"
          >
            <span className="block text-2xl font-bold font-headline text-tertiary">0</span>
            <span className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">Flow Pts</span>
          </button>
        </div>
      </section>

      {/* Highlights (empty) */}
      <section className="px-5 mb-10 flex gap-5 overflow-x-auto no-scrollbar py-2">
        <div className="flex flex-col items-center gap-2 flex-shrink-0 cursor-pointer active:scale-95 transition-transform">
          <div className="w-16 h-16 rounded-full bg-surface-container-high flex items-center justify-center border-2 border-dashed border-outline-variant">
            <Plus size={22} className="text-on-surface-variant/40" />
          </div>
          <span className="text-[11px] font-bold text-on-surface-variant/40 italic">Nuovo</span>
        </div>
      </section>

      {/* Memories grid */}
      <section className="px-5">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold font-headline tracking-tight">Memories</h3>
          <div className="flex gap-2">
            {(['Grid', 'Saved'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'px-4 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95',
                  activeTab === tab
                    ? 'bg-primary/20 text-primary border border-primary/30 shadow-[0_0_12px_rgba(204,151,255,0.2)]'
                    : 'bg-surface-container-high text-on-surface-variant'
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Always empty for now */}
        <div className="py-16 text-center space-y-4 bg-surface-container-high/30 rounded-[2rem] border border-dashed border-white/10">
          <div className="w-14 h-14 rounded-full bg-surface-container-high mx-auto flex items-center justify-center text-on-surface-variant/20">
            <Grid size={28} />
          </div>
          <p className="text-on-surface-variant italic text-sm">Nessun contenuto ancora</p>
          <p className="text-on-surface-variant/40 text-xs">Le tue notti diventeranno ricordi qui.</p>
        </div>
      </section>

      {/* ── Flow Points Modal ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {showPointsModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPointsModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm bg-surface-container-high rounded-[2.5rem] p-8 border border-white/10 shadow-2xl overflow-hidden"
            >
              <button
                onClick={() => setShowPointsModal(false)}
                className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-on-surface-variant active:scale-90 transition-transform"
              >
                <X size={18} />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 rounded-full bg-tertiary/20 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(255,106,159,0.2)]">
                  <Trophy size={36} className="text-tertiary" />
                </div>
                <h3 className="text-2xl font-black font-headline tracking-tight mb-2">Flow Points</h3>
                <p className="text-on-surface-variant text-sm mb-8 leading-relaxed">
                  Accumula punti partecipando agli eventi e sblocca premi esclusivi!
                </p>

                <div className="w-full space-y-4 mb-8">
                  <div className="bg-surface-container-lowest/50 rounded-2xl p-4 border border-white/5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary flex-shrink-0">
                      <Star size={18} />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold">Prossimo Bonus</p>
                      <p className="text-xs text-on-surface-variant">Arriva a 50 punti per un drink omaggio</p>
                    </div>
                  </div>
                  <div className="relative w-full h-2.5 bg-surface-container-lowest rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(bookingCount / 50) * 100}%` }}
                      className="absolute top-0 left-0 h-full bg-gradient-to-r from-tertiary to-primary rounded-full"
                    />
                  </div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
                    {bookingCount} / 50 PUNTI
                  </p>
                </div>

                <div className="w-full p-6 bg-gradient-to-br from-primary/10 to-tertiary/10 rounded-3xl border border-white/10">
                  <Gift size={22} className="text-primary mx-auto mb-3" />
                  <h4 className="text-sm font-bold mb-1">Bonus Sbloccabili</h4>
                  <p className="text-[11px] text-on-surface-variant">
                    Accesso VIP, Drink gratuiti, Skip the line e molto altro.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
