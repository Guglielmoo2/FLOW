import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, Calendar, MapPin, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { bookingService } from '@shared/data/bookings';
import { eventService } from '@shared/data/events';
import type { Booking, Event } from '@shared/domain/types';
import { cn } from '../lib/utils';

const STATUS_CONFIG: Record<string, { label: string; icon: React.FC<{ size?: number; className?: string }>; color: string }> = {
  confirmed:  { label: 'Confermato',   icon: CheckCircle2, color: 'text-green-400' },
  pending:    { label: 'In attesa',    icon: Clock,        color: 'text-yellow-400' },
  completed:  { label: 'Completato',   icon: CheckCircle2, color: 'text-primary/60' },
  cancelled:  { label: 'Cancellato',   icon: XCircle,      color: 'text-error' },
  no_show:    { label: 'Non presentato', icon: XCircle,    color: 'text-error/60' },
};

export const Bookings: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [eventsMap, setEventsMap] = useState<Record<string, Event>>({});
  const [loading, setLoading] = useState(true);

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

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-6 pb-32">
        <Ticket size={40} className="text-primary/40" />
        <p className="font-headline font-bold text-lg text-on-surface text-center">
          I tuoi biglietti
        </p>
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
            <p className="text-on-surface-variant text-sm text-center">
              Nessuna prenotazione ancora.
            </p>
            <button
              onClick={() => navigate('/')}
              className="text-primary text-sm font-semibold"
            >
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

              return (
                <button
                  key={booking.id}
                  onClick={() => event && navigate(`/event/${event.id}`)}
                  disabled={!event}
                  className="w-full text-left rounded-2xl border border-white/5 bg-surface-container p-4 space-y-3 active:scale-[0.98] transition-transform"
                >
                  {/* Event title + date */}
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

                  {/* Booking meta */}
                  <div className="flex items-center justify-between text-xs text-on-surface-variant border-t border-white/5 pt-3">
                    <span className="flex items-center gap-1">
                      <Ticket size={12} className="text-primary/70" />
                      {booking.bookingType === 'ticket' ? 'Biglietto' : booking.bookingType}
                    </span>
                    <span className="font-semibold text-on-surface">
                      €{Number(booking.totalAmount).toFixed(0)}
                    </span>
                  </div>
                </button>
              );
            })}
          </>
        )}
      </main>
    </div>
  );
};
