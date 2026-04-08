import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { eventService } from '@shared/data/events';
import { ticketService } from '@shared/data/tickets';
import { venueService } from '@shared/data/venues';
import { bookingService } from '@shared/data/bookings';
import type { Event, TicketTier, Venue } from '@shared/domain/types';
import { cn } from '../lib/utils';

type BookingState = 'idle' | 'loading' | 'success' | 'error';

interface TierState {
  state: BookingState;
  message: string | null;
}

export const EventDetail: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [tiers, setTiers] = useState<TicketTier[]>([]);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);
  const [tierStates, setTierStates] = useState<Record<string, TierState>>({});

  useEffect(() => {
    if (!eventId) return;
    Promise.all([
      eventService.getById(eventId),
      ticketService.listByEvent(eventId),
    ])
      .then(async ([ev, trs]) => {
        setEvent(ev);
        setTiers(trs);
        if (ev?.venueId) {
          const v = await venueService.getById(ev.venueId).catch(() => null);
          setVenue(v);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [eventId]);

  const handleBook = async (tier: TicketTier) => {
    if (!user) {
      navigate(`/login?from=/event/${eventId}`);
      return;
    }

    setTierStates((prev) => ({
      ...prev,
      [tier.id]: { state: 'loading', message: null },
    }));

    try {
      const result = await ticketService.incrementSold(tier.id, 1);

      if (result.success) {
        setTierStates((prev) => ({
          ...prev,
          [tier.id]: { state: 'success', message: `Prenotato! Rimangono ${result.remaining} posti.` },
        }));
        // Write booking record (non-fatal — UI already shows success)
        if (event) {
          bookingService.create({
            venueId: event.venueId,
            eventId: event.id,
            userId: user!.id,
            bookingType: 'ticket',
            status: 'confirmed',
            totalAmount: Number(tier.price),
            currency: tier.currency,
          }).catch(console.error);
        }
        // Refresh tiers to show updated availability
        const updatedTiers = await ticketService.listByEvent(eventId!);
        setTiers(updatedTiers);
      } else {
        const errorMessages: Record<string, string> = {
          already_sold_out:   'Purtroppo i biglietti sono esauriti.',
          insufficient_stock: 'Non ci sono abbastanza posti disponibili.',
          sales_paused:       'La vendita è temporaneamente sospesa.',
          sales_ended:        'La vendita per questo tier è terminata.',
          invalid_quantity:   'Quantità non valida.',
        };
        setTierStates((prev) => ({
          ...prev,
          [tier.id]: {
            state: 'error',
            message: errorMessages[result.errorCode ?? ''] ?? 'Errore nella prenotazione.',
          },
        }));
      }
    } catch {
      setTierStates((prev) => ({
        ...prev,
        [tier.id]: { state: 'error', message: 'Errore di rete. Riprova.' },
      }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 size={32} className="text-primary animate-spin" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <p className="text-on-surface-variant">Evento non trovato.</p>
        <button onClick={() => navigate('/')} className="text-primary text-sm font-semibold">
          Torna alla home
        </button>
      </div>
    );
  }

  const formattedDate = event.date
    ? format(parseISO(event.date), 'EEEE d MMMM yyyy', { locale: it })
    : null;

  return (
    <div className="min-h-screen bg-background pb-32">
      <Header title={event.title} showBack />

      <main className="pt-[calc(4rem+env(safe-area-inset-top,0px))]">
        {/* Hero image */}
        <div className="relative h-64 w-full overflow-hidden bg-surface-container-high">
          {event.imageUrl ? (
            <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="font-headline text-6xl text-on-surface-variant/20 font-black">
                {event.title[0]}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />

          {event.category && (
            <span className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-primary/20 backdrop-blur-sm border border-primary/30 text-primary text-[10px] font-bold uppercase tracking-widest">
              {event.category}
            </span>
          )}
        </div>

        <div className="px-5 space-y-6 pt-4">
          {/* Title + meta */}
          <div className="space-y-3">
            <h1 className="font-headline text-2xl font-black text-on-surface leading-tight">
              {event.title}
            </h1>

            <div className="flex flex-col gap-2">
              {venue && (
                <span className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <MapPin size={15} className="text-primary flex-shrink-0" />
                  {venue.name}
                  {venue.description && ` · ${venue.description}`}
                </span>
              )}
              {formattedDate && (
                <span className="flex items-center gap-2 text-sm text-on-surface-variant capitalize">
                  <Calendar size={15} className="text-primary flex-shrink-0" />
                  {formattedDate}
                </span>
              )}
              {event.startTime && (
                <span className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <Clock size={15} className="text-primary flex-shrink-0" />
                  {String(event.startTime).slice(0, 5)}
                  {event.endTime && ` – ${String(event.endTime).slice(0, 5)}`}
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {event.description && (
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {event.description}
            </p>
          )}

          {/* Ticket tiers */}
          {tiers.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-headline font-bold text-base text-on-surface flex items-center gap-2">
                <Users size={16} className="text-primary" />
                Biglietti disponibili
              </h2>

              <div className="space-y-3">
                {tiers.map((tier) => {
                  const ts = tierStates[tier.id];
                  const remaining = tier.quantityTotal - tier.quantitySold;
                  const isSoldOut = tier.salesStatus === 'sold_out' || remaining <= 0;
                  const isUnavailable = ['paused', 'ended'].includes(tier.salesStatus);
                  const isBooked = ts?.state === 'success';

                  return (
                    <motion.div
                      key={tier.id}
                      layout
                      className={cn(
                        'rounded-2xl border p-4 space-y-3 transition-colors',
                        isBooked
                          ? 'border-green-500/30 bg-green-500/5'
                          : 'border-white/5 bg-surface-container'
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-on-surface">{tier.name}</p>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {isSoldOut ? (
                              <span className="text-error">Esauriti</span>
                            ) : isUnavailable ? (
                              <span className="text-on-surface-variant/60">Non disponibile</span>
                            ) : (
                              <>
                                <span className="text-primary font-semibold">{remaining}</span>
                                {' '}di {tier.quantityTotal} disponibili
                              </>
                            )}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-headline font-black text-lg text-on-surface">
                            €{Number(tier.price).toFixed(0)}
                          </p>
                          <p className="text-[10px] text-on-surface-variant uppercase tracking-widest">
                            {tier.currency}
                          </p>
                        </div>
                      </div>

                      {/* Feedback message */}
                      <AnimatePresence>
                        {ts?.message && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className={cn(
                              'flex items-center gap-2 text-xs font-medium rounded-lg px-3 py-2',
                              ts.state === 'success'
                                ? 'bg-green-500/10 text-green-400'
                                : 'bg-error/10 text-error'
                            )}
                          >
                            {ts.state === 'success'
                              ? <CheckCircle2 size={14} />
                              : <AlertCircle size={14} />}
                            {ts.message}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* CTA */}
                      <button
                        onClick={() => handleBook(tier)}
                        disabled={
                          isSoldOut ||
                          isUnavailable ||
                          ts?.state === 'loading' ||
                          ts?.state === 'success'
                        }
                        className={cn(
                          'w-full py-3 rounded-xl text-sm font-bold uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2',
                          isSoldOut || isUnavailable
                            ? 'bg-surface-container-high text-on-surface-variant cursor-not-allowed'
                            : ts?.state === 'success'
                              ? 'bg-green-500/20 text-green-400 cursor-default'
                              : 'bg-primary text-on-primary shadow-lg shadow-primary/25 hover:opacity-90'
                        )}
                      >
                        {ts?.state === 'loading' && <Loader2 size={14} className="animate-spin" />}
                        {ts?.state === 'success'
                          ? '✓ Prenotato'
                          : isSoldOut
                            ? 'Esaurito'
                            : isUnavailable
                              ? 'Non disponibile'
                              : user
                                ? 'Prenota'
                                : 'Accedi per prenotare'}
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {tiers.length === 0 && (
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5 text-center">
              <p className="text-on-surface-variant text-sm">
                Nessun biglietto disponibile per questo evento.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
