import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, Calendar, Loader2, CheckCircle2, XCircle, Clock, AlertTriangle, QrCode } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { bookingService } from '@shared/data/bookings';
import { eventService } from '@shared/data/events';
import type { Booking, Event } from '@shared/domain/types';
import { cn } from '../lib/utils';

const STATUS_CONFIG: Record<string, {
  label: string;
  icon: React.FC<{ size?: number; className?: string }>;
  color: string;
}> = {
  confirmed:  { label: 'Confermato',      icon: CheckCircle2, color: 'text-green-400' },
  pending:    { label: 'In attesa',       icon: Clock,        color: 'text-yellow-400' },
  completed:  { label: 'Completato',      icon: CheckCircle2, color: 'text-primary/60' },
  cancelled:  { label: 'Cancellato',      icon: XCircle,      color: 'text-error' },
  no_show:    { label: 'Non presentato',  icon: XCircle,      color: 'text-error/60' },
};

const BOOKING_TYPE_LABEL: Record<string, string> = {
  ticket: 'Biglietto',
  table:  'Tavolo',
  hybrid: 'Biglietto + Tavolo',
};

const CANCELLABLE = new Set(['pending', 'confirmed']);

export const Bookings: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [eventsMap, setEventsMap] = useState<Record<string, Event>>({});
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);   // id in confirm mode
  const [processingId, setProcessingId] = useState<string | null>(null);   // id being cancelled

  useEffect(() => {
    if (!user) return;
    bookingService
      .listMyBookings()
      .then(async (bks) => {
        setBookings(bks);
        const eventIds = [...new Set(bks.map((b) => b.eventId).filter(Boolean) as string[])];
        if (eventIds.length > 0) {
          const events = await Promise.all(eventIds.map((id) => eventService.getById(id).catch(() => null)));
          const map: Record<string, Event> = {};
          events.forEach((e) => { if (e) map[e.id] = e; });
          setEventsMap(map);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const handleCancel = async (id: string) => {
    setProcessingId(id);
    setCancellingId(null);
    try {
      await bookingService.cancel(id);
      setBookings((prev) =>
        prev.map((b) => b.id === id ? { ...b, status: 'cancelled' } : b)
      );
    } catch (err) {
      console.error('[Bookings] cancel failed', err);
    } finally {
      setProcessingId(null);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-6 pb-32">
        <Ticket size={40} className="text-primary/40" />
        <p className="font-headline font-bold text-lg text-on-surface text-center">I tuoi biglietti</p>
        <p className="text-on-surface-variant text-sm text-center">
          Accedi per vedere le tue prenotazioni.
        </p>
        <button
          onClick={() => navigate('/login?from=/bookings')}
          className="px-8 py-3 rounded-xl bg-primary text-on-primary font-bold text-sm uppercase tracking-widest shadow-lg shadow-primary/25 active:scale-95 transition-all"
        >
          Accedi
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header title="I miei biglietti" />
      <main className="pt-[calc(4rem+env(safe-area-inset-top,0px))] px-5 space-y-4">
        {loading ? (
          <div className="flex justify-center pt-20">
            <Loader2 size={32} className="text-primary animate-spin" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center pt-20 gap-4">
            <Ticket size={48} className="text-primary/30" />
            <p className="text-on-surface-variant text-sm text-center">Nessuna prenotazione ancora.</p>
            <button onClick={() => navigate('/')} className="text-primary text-sm font-semibold">
              Esplora eventi
            </button>
          </div>
        ) : (
          <>
            <p className="text-on-surface-variant text-xs font-semibold uppercase tracking-widest pt-4">
              {bookings.length} {bookings.length === 1 ? 'prenotazione' : 'prenotazioni'}
            </p>
            {bookings.map((booking) => {
              const event = booking.eventId ? eventsMap[booking.eventId] : null;
              const statusCfg = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
              const StatusIcon = statusCfg.icon;
              const canCancel = CANCELLABLE.has(booking.status);
              const isConfirming = cancellingId === booking.id;
              const isProcessing = processingId === booking.id;

              return (
                <motion.div
                  key={booking.id}
                  layout
                  className="rounded-2xl border border-white/5 bg-surface-container p-4 space-y-3"
                >
                  {/* Click area → navigate to event */}
                  <button
                    onClick={() => event && navigate(`/event/${event.id}`)}
                    disabled={!event}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-headline font-bold text-sm text-on-surface leading-snug truncate">
                          {event?.title ?? 'Evento'}
                        </p>
                        {event?.date && (
                          <span className="flex items-center gap-1 text-xs text-on-surface-variant mt-1">
                            <Calendar size={12} className="text-primary/70 flex-shrink-0" />
                            {format(parseISO(event.date), 'd MMM yyyy', { locale: it })}
                          </span>
                        )}
                      </div>
                      <div className={cn('flex items-center gap-1 flex-shrink-0', statusCfg.color)}>
                        <StatusIcon size={14} />
                        <span className="text-[10px] font-bold uppercase tracking-widest">
                          {statusCfg.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-on-surface-variant border-t border-white/5 pt-3 mt-3">
                      <span className="flex items-center gap-1">
                        <Ticket size={12} className="text-primary/70" />
                        {BOOKING_TYPE_LABEL[booking.bookingType] ?? booking.bookingType}
                      </span>
                      <span className="font-semibold text-on-surface">
                        €{Number(booking.totalAmount).toFixed(0)}
                      </span>
                    </div>
                  </button>

                  {/* Token / QR section */}
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-surface-container-high border border-white/5">
                    <QrCode size={14} className="text-primary/60 flex-shrink-0" />
                    <span className="text-[10px] text-on-surface-variant uppercase tracking-widest flex-shrink-0">Codice</span>
                    <span className="font-mono text-xs font-bold text-primary tracking-widest flex-1 text-right">
                      {booking.bookingToken
                        ? booking.bookingToken.match(/.{1,4}/g)?.join(' ')
                        : '—'}
                    </span>
                  </div>

                  {/* Cancel section — only for cancellable bookings */}
                  {canCancel && (
                    <AnimatePresence mode="wait">
                      {isConfirming ? (
                        <motion.div
                          key="confirm"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="flex items-center gap-2 pt-1 border-t border-white/5"
                        >
                          <AlertTriangle size={14} className="text-error flex-shrink-0" />
                          <p className="text-xs text-on-surface-variant flex-1">Sicuro di voler annullare?</p>
                          <button
                            onClick={() => handleCancel(booking.id)}
                            className="px-3 py-1.5 rounded-lg bg-error/20 border border-error/30 text-error text-[11px] font-bold uppercase tracking-widest hover:bg-error/30 transition-all active:scale-95"
                          >
                            Sì, annulla
                          </button>
                          <button
                            onClick={() => setCancellingId(null)}
                            className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-white/10 text-on-surface-variant text-[11px] font-bold uppercase tracking-widest hover:border-white/20 transition-all active:scale-95"
                          >
                            No
                          </button>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="btn"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="pt-1 border-t border-white/5"
                        >
                          <button
                            onClick={() => setCancellingId(booking.id)}
                            disabled={isProcessing}
                            className="flex items-center gap-1.5 text-[11px] text-error/60 font-semibold hover:text-error transition-colors disabled:opacity-40"
                          >
                            {isProcessing ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
                            Annulla prenotazione
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}
                </motion.div>
              );
            })}
          </>
        )}
      </main>
    </div>
  );
};
