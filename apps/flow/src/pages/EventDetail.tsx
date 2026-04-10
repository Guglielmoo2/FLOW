import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Calendar, Clock, MapPin, Users, CheckCircle2, AlertCircle,
  Loader2, Sofa, Crown, LayoutGrid, UserCheck, X, Ticket as TicketIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { eventService } from '@shared/data/events';
import { ticketService } from '@shared/data/tickets';
import { venueService } from '@shared/data/venues';
import { bookingService } from '@shared/data/bookings';
import { tableService } from '@shared/data/tables';
import { staffService } from '@shared/data/staff';
import type { Event, TicketTier, Venue, EventTable, StaffMember } from '@shared/domain/types';
import { cn } from '../lib/utils';

type BookingState = 'idle' | 'loading' | 'success' | 'error';

interface TierState {
  state: BookingState;
  message: string | null;
}

interface TableState {
  state: BookingState;
  message: string | null;
}

const TABLE_TYPE_CONFIG = {
  vip:      { label: 'VIP',      icon: Crown,      color: 'text-yellow-400',  bg: 'bg-yellow-400/10',  border: 'border-yellow-400/20' },
  booth:    { label: 'Booth',    icon: Sofa,       color: 'text-secondary',   bg: 'bg-secondary/10',   border: 'border-secondary/20' },
  standard: { label: 'Standard', icon: LayoutGrid, color: 'text-primary',     bg: 'bg-primary/10',     border: 'border-primary/20' },
};

export const EventDetail: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [tiers, setTiers] = useState<TicketTier[]>([]);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [tables, setTables] = useState<EventTable[]>([]);
  const [prs, setPrs] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [tierStates, setTierStates] = useState<Record<string, TierState>>({});
  const [tableStates, setTableStates] = useState<Record<string, TableState>>({});
  const [selectedPrId, setSelectedPrId] = useState<string | null>(null);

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
          const [v, tbls, stf] = await Promise.all([
            venueService.getById(ev.venueId).catch(() => null),
            tableService.listByVenue({ venueId: ev.venueId, eventId: ev.id ?? undefined, status: 'available' }).catch(() => []),
            staffService.listByVenue({ venueId: ev.venueId }).catch(() => []),
          ]);
          setVenue(v);
          setTables(tbls);
          setPrs(stf.filter((s) => s.roleTitle?.toLowerCase().includes('pr') && s.status === 'active'));
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [eventId]);

  // ── Ticket booking ──────────────────────────────────────────────────────────

  const handleBookTicket = async (tier: TicketTier) => {
    if (!user) { navigate(`/login?from=/event/${eventId}`); return; }

    setTierStates((prev) => ({ ...prev, [tier.id]: { state: 'loading', message: null } }));

    try {
      const result = await ticketService.incrementSold(tier.id, 1);

      if (result.success) {
        setTierStates((prev) => ({
          ...prev,
          [tier.id]: { state: 'success', message: `Prenotato! Rimangono ${result.remaining} posti.` },
        }));
        if (event) {
          bookingService.create({
            venueId: event.venueId,
            eventId: event.id,
            userId: user.id,
            staffId: selectedPrId ?? undefined,
            bookingType: 'ticket',
            status: 'confirmed',
            totalAmount: Number(tier.price),
            currency: tier.currency,
          }).catch(console.error);
        }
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
          [tier.id]: { state: 'error', message: errorMessages[result.errorCode ?? ''] ?? 'Errore nella prenotazione.' },
        }));
      }
    } catch {
      setTierStates((prev) => ({
        ...prev,
        [tier.id]: { state: 'error', message: 'Errore di rete. Riprova.' },
      }));
    }
  };

  // ── Table booking ───────────────────────────────────────────────────────────

  const handleBookTable = async (table: EventTable) => {
    if (!user) { navigate(`/login?from=/event/${eventId}`); return; }
    if (!event) return;

    setTableStates((prev) => ({ ...prev, [table.id]: { state: 'loading', message: null } }));

    try {
      await Promise.all([
        bookingService.create({
          venueId: event.venueId,
          eventId: event.id,
          userId: user.id,
          staffId: selectedPrId ?? undefined,
          bookingType: 'table',
          status: 'confirmed',
          totalAmount: Number(table.price ?? table.minSpend ?? 0),
          currency: 'EUR',
        }),
        tableService.update(table.id, { status: 'reserved' }),
      ]);

      setTableStates((prev) => ({
        ...prev,
        [table.id]: { state: 'success', message: 'Tavolo prenotato!' },
      }));
      // Remove from available list after brief delay so user sees confirmation
      setTimeout(() => {
        setTables((prev) => prev.filter((t) => t.id !== table.id));
      }, 1800);
    } catch {
      setTableStates((prev) => ({
        ...prev,
        [table.id]: { state: 'error', message: 'Errore. Riprova.' },
      }));
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────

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
            <p className="text-sm text-on-surface-variant leading-relaxed">{event.description}</p>
          )}

          {/* ── PR selector ────────────────────────────────────────────────── */}
          {prs.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <UserCheck size={15} className="text-primary flex-shrink-0" />
                <h2 className="font-headline font-bold text-base text-on-surface">
                  Chi ti ha invitato?
                </h2>
                <span className="text-[10px] text-on-surface-variant uppercase tracking-widest">(opzionale)</span>
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {/* "Nessuno" pill */}
                <button
                  onClick={() => setSelectedPrId(null)}
                  className={cn(
                    'flex-none flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest border transition-all active:scale-95',
                    selectedPrId === null
                      ? 'bg-surface-container-high border-white/20 text-on-surface'
                      : 'bg-surface-container border-white/5 text-on-surface-variant'
                  )}
                >
                  <X size={12} />
                  Nessuno
                </button>
                {prs.map((pr) => (
                  <button
                    key={pr.id}
                    onClick={() => setSelectedPrId(pr.id)}
                    className={cn(
                      'flex-none flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all active:scale-95',
                      selectedPrId === pr.id
                        ? 'bg-primary/20 border-primary/40 text-primary shadow-[0_0_12px_rgba(204,151,255,0.2)]'
                        : 'bg-surface-container border-white/5 text-on-surface-variant hover:border-primary/20'
                    )}
                  >
                    {pr.imageUrl ? (
                      <img src={pr.imageUrl} alt={pr.name} className="w-5 h-5 rounded-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
                        <span className="text-[9px] font-black text-primary">{pr.name[0]}</span>
                      </div>
                    )}
                    {pr.name}
                  </button>
                ))}
              </div>
              {selectedPrId && (
                <p className="text-[11px] text-primary/70">
                  Riferimento PR: <strong>{prs.find((p) => p.id === selectedPrId)?.name}</strong>
                </p>
              )}
            </div>
          )}

          {/* ── Ticket tiers ───────────────────────────────────────────────── */}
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
                            {ts.state === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                            {ts.message}
                          </motion.div>
                        )}
                      </AnimatePresence>
                      <button
                        onClick={() => handleBookTicket(tier)}
                        disabled={isSoldOut || isUnavailable || ts?.state === 'loading' || ts?.state === 'success'}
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
                      {ts?.state === 'success' && (
                        <button
                          onClick={() => navigate('/bookings')}
                          className="w-full flex items-center justify-center gap-1.5 text-xs text-primary font-semibold py-1 hover:opacity-80 transition-opacity"
                        >
                          <TicketIcon size={13} />
                          Vedi il tuo biglietto
                        </button>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {tiers.length === 0 && tables.length === 0 && (
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5 text-center">
              <p className="text-on-surface-variant text-sm">
                Nessun biglietto o tavolo disponibile per questo evento.
              </p>
            </div>
          )}

          {/* ── Table booking ───────────────────────────────────────────────── */}
          {tables.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-headline font-bold text-base text-on-surface flex items-center gap-2">
                <Sofa size={16} className="text-primary" />
                Tavoli disponibili
              </h2>
              <div className="space-y-3">
                {tables.map((table) => {
                  const ts = tableStates[table.id];
                  const cfg = TABLE_TYPE_CONFIG[table.tableType] ?? TABLE_TYPE_CONFIG.standard;
                  const TypeIcon = cfg.icon;
                  const isBooked = ts?.state === 'success';

                  return (
                    <motion.div
                      key={table.id}
                      layout
                      className={cn(
                        'rounded-2xl border p-4 space-y-3 transition-colors',
                        isBooked
                          ? 'border-green-500/30 bg-green-500/5'
                          : `${cfg.border} ${cfg.bg}`
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', cfg.bg, 'border', cfg.border)}>
                            <TypeIcon size={16} className={cfg.color} />
                          </div>
                          <div>
                            <p className="font-semibold text-sm text-on-surface">
                              {cfg.label} — Tavolo {table.tableNumber}
                            </p>
                            <p className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1.5">
                              <Users size={11} />
                              {table.capacity} persone
                              {table.minSpend != null && (
                                <> · <span className="text-primary/80">min €{table.minSpend}</span></>
                              )}
                            </p>
                          </div>
                        </div>
                        {(table.price != null || table.minSpend != null) && (
                          <div className="text-right flex-shrink-0">
                            <p className={cn('font-headline font-black text-lg', cfg.color)}>
                              €{Number(table.price ?? table.minSpend).toFixed(0)}
                            </p>
                          </div>
                        )}
                      </div>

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
                            {ts.state === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                            {ts.message}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <button
                        onClick={() => handleBookTable(table)}
                        disabled={ts?.state === 'loading' || ts?.state === 'success'}
                        className={cn(
                          'w-full py-3 rounded-xl text-sm font-bold uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2',
                          ts?.state === 'success'
                            ? 'bg-green-500/20 text-green-400 cursor-default'
                            : `bg-primary text-on-primary shadow-lg shadow-primary/25 hover:opacity-90 disabled:opacity-50`
                        )}
                      >
                        {ts?.state === 'loading' && <Loader2 size={14} className="animate-spin" />}
                        {ts?.state === 'success'
                          ? '✓ Tavolo prenotato'
                          : user
                            ? 'Prenota tavolo'
                            : 'Accedi per prenotare'}
                      </button>
                      {ts?.state === 'success' && (
                        <button
                          onClick={() => navigate('/bookings')}
                          className="w-full flex items-center justify-center gap-1.5 text-xs text-primary font-semibold py-1 hover:opacity-80 transition-opacity"
                        >
                          <TicketIcon size={13} />
                          Vedi la tua prenotazione
                        </button>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
