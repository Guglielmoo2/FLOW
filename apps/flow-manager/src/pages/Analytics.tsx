import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Clock,
  AlertTriangle,
  Users,
  GlassWater,
  Star,
  Zap,
  Check,
  ArrowRight,
  Sparkles,
  Bell,
  Settings,
  ShieldAlert,
  Gauge,
  CalendarCheck,
  Armchair,
  DoorOpen,
  UserPlus,
  Grid,
  Download,
  ChevronRight,
  UserMinus,
  XCircle,
  Timer,
  Heart,
  Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useVenue } from '../context/VenueContext';
import { TopBar } from '../components/TopBar';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { format, parseISO, subDays } from 'date-fns';
import { it } from 'date-fns/locale';
import { analyticsService } from '../shared/data/analytics';
import { bookingService } from '../shared/data/bookings';
import { eventService } from '../shared/data/events';
import type { AnalyticsSnapshot } from '../shared/domain/types';

// ------------------------------------
// Payload shape dei daily snapshot
// (rispecchia generate_venue_snapshot in migration 010/011)
// ------------------------------------
interface SnapshotPayload {
  totalRevenue?:      number;
  ticketRevenue?:     number;
  ticketsSold?:       number;
  ticketsCapacity?:   number;
  occupancyRate?:     number;  // 0–1
  avgSpend?:          number;
  eventsTotal?:       number;
  eventsPublished?:   number;
  tablesTotal?:       number;
  tablesOccupied?:    number;
  tableOccupancyRate?: number;
  activeStaff?:       number;
  snapshotDate?:      string;
}

// ------------------------------------
// Mapper helpers
// ------------------------------------

function getPayload(snapshot: AnalyticsSnapshot | null): SnapshotPayload {
  return (snapshot?.payloadJson ?? {}) as SnapshotPayload;
}

function fmtRevenue(val: number | undefined | null): string {
  if (val == null) return '—';
  return `€${Math.round(Number(val)).toLocaleString('it-IT')}`;
}

function fmtPct(val: number | undefined | null): string {
  if (val == null) return '—';
  return `${Math.round(Number(val) * 100)}%`;
}

function fmtNum(val: number | undefined | null, fallback = '—'): string {
  if (val == null) return fallback;
  return Math.round(Number(val)).toString();
}

/** Mappa uno snapshot daily in un punto per l'AreaChart a 30 giorni */
function toTrendPoint(s: AnalyticsSnapshot) {
  const p = getPayload(s);
  return {
    date:         format(parseISO(s.snapshotDate), 'd MMM', { locale: it }),
    ticketsSold:  Number(p.ticketsSold  ?? 0),
    occupancyPct: Math.round(Number(p.occupancyRate ?? 0) * 100),
  };
}

/** Mappa gli ultimi N snapshot daily in punti per il bar chart settimanale */
function toWeekBarPoint(s: AnalyticsSnapshot, i: number) {
  const p = getPayload(s);
  const day = format(parseISO(s.snapshotDate), 'EEE', { locale: it })
    .slice(0, 3)
    .toUpperCase();
  return {
    day,
    value:     Math.round(Number(p.totalRevenue ?? 0) / 1000),   // k€
    rawRevenue: Number(p.totalRevenue ?? 0),
    isLast:    i === 0,   // il più recente
  };
}

// ------------------------------------
// Helper: mappa start_time "HH:MM:SS" → slot notturno (0–4)
// Slot: 0=20-22h, 1=22-00h, 2=00-02h, 3=02-04h, 4=04-06h
// ------------------------------------
function timeToSlot(t: string | null): number | null {
  if (!t) return null;
  const h = parseInt(t.slice(0, 2), 10);
  if (h >= 20 && h < 22) return 0;
  if (h >= 22)           return 1;
  if (h >= 0 && h < 2)  return 2;
  if (h >= 2 && h < 4)  return 3;
  if (h >= 4 && h < 6)  return 4;
  return null; // fuori finestra notturna
}

// ------------------------------------
// Component
// ------------------------------------

export const Analytics: React.FC = () => {
  const { selectedVenue } = useVenue();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'flow'>('overview');

  const [latestDaily,    setLatestDaily]    = useState<AnalyticsSnapshot | null>(null);
  const [latestWeekly,   setLatestWeekly]   = useState<AnalyticsSnapshot | null>(null);
  const [prevWeekly,     setPrevWeekly]     = useState<AnalyticsSnapshot | null>(null);
  const [dailySnapshots, setDailySnapshots] = useState<AnalyticsSnapshot[]>([]);
  const [revenueByType,  setRevenueByType]  = useState<{ ticket: number; table: number; hybrid: number } | null>(null);
  const [peakHeatmap,    setPeakHeatmap]    = useState<number[][] | null>(null); // [5 slots][7 days]
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    if (!selectedVenue?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    const venueId  = selectedVenue.id;
    const fromDate = format(subDays(new Date(), 30), 'yyyy-MM-dd');

    Promise.all([
      analyticsService.getLatest(venueId, 'daily'),
      analyticsService.listByVenue({ venueId, snapshotType: 'weekly' }),   // per trend settimanale
      analyticsService.listByVenue({ venueId, snapshotType: 'daily', fromDate }),
      bookingService.revenueByType(venueId),
      eventService.listByVenue({ venueId }),                                  // per Peak Hours heatmap
    ])
      .then(([daily, weeklies, series, revByType, events]) => {
        setLatestDaily(daily);

        // Ordine decrescente — weeklies[0] = ultimo, weeklies[1] = precedente
        const sortedW = [...weeklies].sort((a, b) => b.snapshotDate.localeCompare(a.snapshotDate));
        setLatestWeekly(sortedW[0] ?? null);
        setPrevWeekly(sortedW[1] ?? null);

        // Ordine ascendente per il grafico
        setDailySnapshots([...series].sort(
          (a, b) => a.snapshotDate.localeCompare(b.snapshotDate)
        ));

        setRevenueByType(revByType);

        // ── Peak Hours heatmap da eventi pubblicati ──────────────────
        // matrice [slot 0-4][giorno 0=Lun...6=Dom]
        const matrix: number[][] = Array.from({ length: 5 }, () => new Array(7).fill(0));
        for (const ev of events) {
          if (!ev.date || !ev.startTime) continue;
          const slot = timeToSlot(String(ev.startTime));
          if (slot === null) continue;
          const jsDay  = new Date(ev.date).getDay(); // 0=Dom...6=Sab
          const dayIdx = (jsDay + 6) % 7;            // 0=Lun...6=Dom
          matrix[slot][dayIdx]++;
        }
        setPeakHeatmap(matrix);
      })
      .catch((err) => {
        console.error('[Analytics] fetch error', err);
        setError('Impossibile caricare i dati. Riprova.');
      })
      .finally(() => setLoading(false));
  }, [selectedVenue?.id]);

  // -------------------------------------------------------
  // Computed values
  // -------------------------------------------------------
  const lp = getPayload(latestDaily);   // latest daily payload
  const wp = getPayload(latestWeekly);  // latest weekly payload

  const totalRevenue   = lp.totalRevenue;
  const occupancyRate  = lp.occupancyRate;
  const tablesTotal    = lp.tablesTotal    ?? 0;
  const tablesOccupied = lp.tablesOccupied ?? 0;
  const tablesAvail    = Math.max(0, tablesTotal - tablesOccupied);

  const weeklyRevenue = wp.totalRevenue;

  // ── Week-over-week trend ────────────────────────────────────────────────────
  const pwp           = getPayload(prevWeekly);
  const weeklyTrend   = (weeklyRevenue != null && pwp.totalRevenue != null && pwp.totalRevenue > 0)
    ? ((weeklyRevenue - pwp.totalRevenue) / pwp.totalRevenue) * 100
    : null;
  const weeklyOccupancy = wp.occupancyRate;

  // ── Revenue Sources pie data (reale) ───────────────────────────────────────
  const revTotal = revenueByType
    ? revenueByType.ticket + revenueByType.table + revenueByType.hybrid
    : 0;
  const pct = (v: number) => revTotal > 0 ? Math.round((v / revTotal) * 100) : 0;
  const revSourceData = revenueByType && revTotal > 0
    ? [
        { name: 'Ticket',  value: pct(revenueByType.ticket),  color: 'var(--primary)',   raw: revenueByType.ticket },
        { name: 'Tavolo',  value: pct(revenueByType.table),   color: 'var(--secondary)', raw: revenueByType.table },
        { name: 'Hybrid',  value: pct(revenueByType.hybrid),  color: 'var(--tertiary)',  raw: revenueByType.hybrid },
      ].filter((d) => d.value > 0)
    : [
        { name: 'Ticket',  value: 65, color: 'var(--primary)',   raw: 0 },
        { name: 'Tavolo',  value: 25, color: 'var(--secondary)', raw: 0 },
        { name: 'Hybrid',  value: 10, color: 'var(--tertiary)',  raw: 0 },
      ];
  const hasRevData = revenueByType != null && revTotal > 0;

  // ── Peak Hours heatmap normalizzata (0–1) ──────────────────────────────────
  const heatmaxVal = peakHeatmap
    ? Math.max(...peakHeatmap.flat(), 1)
    : 1;
  const normalizedHeatmap = peakHeatmap
    ? peakHeatmap.map((row) => row.map((v) => v / heatmaxVal))
    : null;

  // Trend chart — 30 giorni di daily snapshots
  const trendData = dailySnapshots.map(toTrendPoint);
  const hasData   = trendData.length > 0;

  // Bar chart settimanale — ultimi 7 daily snapshot (ordinati dal più recente)
  const last7 = [...dailySnapshots].reverse().slice(0, 7);
  const weekBarData = last7.map(toWeekBarPoint).reverse();
  const maxWeekBar  = Math.max(...weekBarData.map(d => d.value), 1);

  // -------------------------------------------------------
  // Loading / Error states
  // -------------------------------------------------------
  const LoadingOverlay = () => (
    <div className="flex items-center justify-center py-20 text-text-muted gap-3">
      <Loader2 className="w-5 h-5 animate-spin" />
      <span className="text-sm font-bold uppercase tracking-widest">Caricamento dati…</span>
    </div>
  );

  const ErrorBanner = () => (
    <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium mb-6">
      <AlertTriangle className="w-5 h-5 flex-shrink-0" />
      {error}
    </div>
  );

  const EmptyState = ({ message }: { message: string }) => (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-text-muted">
      <BarChart3 className="w-10 h-10 opacity-30" />
      <p className="text-sm font-bold uppercase tracking-widest opacity-60">{message}</p>
    </div>
  );

  return (
    <div className="flex-1 min-h-screen bg-surface transition-colors duration-500">
      <header className="flex justify-between items-center w-full px-10 py-6 bg-surface/50 backdrop-blur-md sticky top-0 z-30 border-b border-surface-accent">
        <div className="flex flex-col">
          <h1 className="text-xl font-bold text-primary tracking-tight">Flow Analytics</h1>
          <p className="text-[0.6875rem] uppercase text-text-muted tracking-widest font-semibold mt-1">
            {selectedVenue?.name} • Intelligence Dashboard
          </p>
        </div>

        <div className="flex items-center bg-surface-soft p-1 rounded-full border border-surface-accent shadow-inner">
          <button
            onClick={() => setActiveTab('overview')}
            className={cn(
              'px-8 py-2 rounded-full text-[0.6875rem] uppercase font-black tracking-widest transition-all duration-300',
              activeTab === 'overview'
                ? 'bg-primary text-white shadow-lg shadow-primary/30'
                : 'text-text-muted hover:text-text-main'
            )}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('flow')}
            className={cn(
              'px-8 py-2 rounded-full text-[0.6875rem] uppercase font-black tracking-widest transition-all duration-300',
              activeTab === 'flow'
                ? 'bg-primary text-white shadow-lg shadow-primary/30'
                : 'text-text-muted hover:text-text-main'
            )}
          >
            Real-time Flow
          </button>
        </div>

        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 px-4 py-2 bg-surface-soft rounded-xl border border-surface-accent text-[0.6875rem] font-bold uppercase tracking-widest text-text-muted hover:text-text-main transition-all">
            <Download className="w-4 h-4" /> Export
          </button>
          <div className="h-10 w-10 rounded-full bg-surface-soft overflow-hidden border-2 border-surface-accent shadow-sm">
            <img
              alt="User Profile"
              className="h-full w-full object-cover"
              src="https://picsum.photos/seed/manager/100/100"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </header>

      <main className="p-10 max-w-[1600px] mx-auto">
        {error && <ErrorBanner />}

        <AnimatePresence mode="wait">
          {activeTab === 'overview' ? (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-10"
            >
              {/* ── Main Financials & AI ── */}
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">

                  {/* Total Revenue — DATI REALI */}
                  <div className="glass p-8 rounded-[2.5rem] border-l-8 border-primary relative overflow-hidden group">
                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-all" />
                    <div className="flex justify-between items-start mb-8">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                        <DollarSign className="w-6 h-6" />
                      </div>
                      <div className="text-right">
                        <span className="px-3 py-1 bg-green-500/10 text-green-500 text-[0.6875rem] font-black rounded-full border border-green-500/20">
                          Snapshot
                        </span>
                        <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest mt-1">ultimo aggiornamento</p>
                      </div>
                    </div>
                    <p className="text-[0.6875rem] uppercase tracking-widest text-text-muted font-bold mb-1">Total Revenue</p>
                    {loading ? (
                      <div className="h-16 flex items-center">
                        <Loader2 className="w-6 h-6 animate-spin text-primary/50" />
                      </div>
                    ) : (
                      <h2 className="text-5xl font-black text-text-main tracking-tighter leading-none mb-4">
                        {fmtRevenue(totalRevenue)}
                      </h2>
                    )}
                    <div className="flex items-center gap-4 mt-8 pt-8 border-t border-surface-accent">
                      <div className="flex-1">
                        <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest mb-1">
                          Occupancy Biglietti
                        </p>
                        <div className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-700"
                            style={{ width: `${Math.round((lp.occupancyRate ?? 0) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <span className="text-xs font-bold text-text-main">
                        {fmtPct(lp.occupancyRate)}
                      </span>
                    </div>
                  </div>

                  {/* Weekly Revenue — dati reali da snapshot settimanale */}
                  <div className="glass p-8 rounded-[2.5rem] border-l-8 border-secondary relative overflow-hidden group">
                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-secondary/5 rounded-full blur-3xl group-hover:bg-secondary/10 transition-all" />
                    <div className="flex justify-between items-start mb-8">
                      <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary border border-secondary/20">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div className="text-right">
                        {weeklyTrend != null ? (
                          <>
                            <span className={cn(
                              'px-3 py-1 text-[0.6875rem] font-black rounded-full border',
                              weeklyTrend >= 0
                                ? 'bg-green-500/10 text-green-400 border-green-500/20'
                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                            )}>
                              {weeklyTrend >= 0 ? '+' : ''}{weeklyTrend.toFixed(1)}%
                            </span>
                            <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest mt-1">vs settimana prec.</p>
                          </>
                        ) : (
                          <span className="px-3 py-1 bg-surface-soft text-text-muted text-[0.6875rem] font-black rounded-full border border-surface-accent">Snapshot</span>
                        )}
                      </div>
                    </div>
                    <p className="text-[0.6875rem] uppercase tracking-widest text-text-muted font-bold mb-1">Ricavi Settimanali</p>
                    {loading ? (
                      <div className="h-16 flex items-center">
                        <Loader2 className="w-6 h-6 animate-spin text-secondary/50" />
                      </div>
                    ) : (
                      <h2 className="text-5xl font-black text-text-main tracking-tighter leading-none mb-4">
                        {fmtRevenue(weeklyRevenue)}
                      </h2>
                    )}
                    <div className="flex items-center gap-4 mt-8 pt-8 border-t border-surface-accent">
                      <div className="flex-1">
                        <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest mb-1">Occupancy Sett.</p>
                        <div className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden">
                          <div
                            className="h-full bg-secondary rounded-full transition-all duration-700"
                            style={{ width: `${Math.round((weeklyOccupancy ?? 0) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <span className="text-xs font-bold text-text-main">{fmtPct(weeklyOccupancy)}</span>
                    </div>
                  </div>
                </div>

                {/* AI Insight Panel — invariato */}
                <div
                  onClick={() => navigate('/ai-insights')}
                  className="col-span-12 lg:col-span-4 bg-gradient-to-br from-surface to-surface-soft p-8 rounded-[2.5rem] text-text-main cursor-pointer hover:scale-[1.02] transition-all shadow-2xl border border-surface-accent group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[100px] -mr-32 -mt-32 group-hover:bg-primary/20 transition-all" />
                  <div className="flex items-center justify-between mb-8 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary border border-primary/20 shadow-lg shadow-primary/10">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <span className="text-[0.6875rem] uppercase tracking-widest font-black">Lumina AI Intelligence</span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-text-muted group-hover:text-text-main transition-colors" />
                  </div>
                  <div className="space-y-6 relative z-10">
                    <div className="p-5 rounded-2xl bg-surface-soft border border-surface-accent hover:bg-surface-accent transition-all">
                      <div className="flex items-center gap-2 text-primary mb-2">
                        <Clock className="w-4 h-4" />
                        <span className="text-[0.6rem] font-black uppercase tracking-widest">Peak Demand Alert</span>
                      </div>
                      <p className="text-sm font-medium text-text-muted leading-relaxed">"Surge expected at 01:15. Recommend opening VIP Bar 2 early."</p>
                    </div>
                    <div className="p-5 rounded-2xl bg-surface-soft border border-surface-accent hover:bg-surface-accent transition-all">
                      <div className="flex items-center gap-2 text-secondary mb-2">
                        <DollarSign className="w-4 h-4" />
                        <span className="text-[0.6rem] font-black uppercase tracking-widest">Pricing Opportunity</span>
                      </div>
                      <p className="text-sm font-medium text-text-muted leading-relaxed">"High demand for Premium Vodka. Dynamic price shift +15% suggested."</p>
                    </div>
                  </div>
                  <div className="mt-8 pt-6 border-t border-surface-accent flex items-center justify-between relative z-10">
                    <span className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest">Efficiency Score</span>
                    <span className="text-2xl font-black text-primary">94.2%</span>
                  </div>
                </div>
              </div>

              {/* ── Trend Chart & Revenue Sources ── */}
              <div className="grid grid-cols-12 gap-8">

                {/* AreaChart — DATI REALI: 30 giorni daily */}
                <div className="col-span-12 lg:col-span-8 glass p-8 rounded-[2.5rem] border border-surface-accent">
                  <div className="flex items-center justify-between mb-10">
                    <div>
                      <h3 className="text-2xl font-black text-text-main tracking-tight">Tickets & Occupancy</h3>
                      <p className="text-sm text-text-muted">Ultimi 30 giorni — snapshot daily</p>
                    </div>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-primary" />
                        <span className="text-[0.6rem] font-bold text-text-muted uppercase tracking-widest">Tickets Sold</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-secondary" />
                        <span className="text-[0.6rem] font-bold text-text-muted uppercase tracking-widest">Occupancy %</span>
                      </div>
                    </div>
                  </div>

                  <div className="h-80 w-full">
                    {loading ? (
                      <LoadingOverlay />
                    ) : !hasData ? (
                      <EmptyState message="Nessuno snapshot disponibile — il cron job genera dati ogni notte" />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendData}>
                          <defs>
                            <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="var(--primary)"   stopOpacity={0.3} />
                              <stop offset="95%" stopColor="var(--primary)"   stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorOccupancy" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="var(--secondary)" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="var(--secondary)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-accent)" vertical={false} />
                          <XAxis
                            dataKey="date"
                            stroke="var(--text-muted)"
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fontWeight: 'bold' }}
                            interval="preserveStartEnd"
                          />
                          <YAxis hide />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--surface-soft)',
                              border: '1px solid var(--surface-accent)',
                              borderRadius: '12px',
                              color: 'var(--text-main)',
                            }}
                            itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                            formatter={(value: number, name: string) => [
                              name === 'ticketsSold' ? `${value} biglietti` : `${value}%`,
                              name === 'ticketsSold' ? 'Tickets Sold' : 'Occupancy',
                            ]}
                          />
                          <Area
                            type="monotone"
                            dataKey="ticketsSold"
                            stroke="var(--primary)"
                            strokeWidth={4}
                            fillOpacity={1}
                            fill="url(#colorTickets)"
                          />
                          <Area
                            type="monotone"
                            dataKey="occupancyPct"
                            stroke="var(--secondary)"
                            strokeWidth={4}
                            fillOpacity={1}
                            fill="url(#colorOccupancy)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* PieChart Revenue Sources — dati reali da bookingService.revenueByType */}
                <div className="col-span-12 lg:col-span-4 glass p-8 rounded-[2.5rem] border border-surface-accent flex flex-col">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-xl font-black text-text-main tracking-tight">Revenue Sources</h3>
                    {!hasRevData && !loading && (
                      <span className="text-[9px] text-text-muted uppercase font-bold tracking-widest border border-surface-accent rounded-full px-2 py-0.5">Stima</span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted mb-8 uppercase tracking-widest font-bold">Booking type distribution</p>

                  <div className="flex-1 flex items-center justify-center relative">
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest">
                        {hasRevData ? 'Totale Confermati' : 'Ticket Revenue'}
                      </p>
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-primary/50 mt-1" />
                      ) : (
                        <p className="text-3xl font-black text-text-main">
                          {hasRevData
                            ? `€${Math.round(revTotal / 1000)}k`
                            : totalRevenue != null
                              ? `€${Math.round(totalRevenue / 1000)}k`
                              : '—'}
                        </p>
                      )}
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={revSourceData}
                          cx="50%"
                          cy="50%"
                          innerRadius={70}
                          outerRadius={90}
                          paddingAngle={8}
                          dataKey="value"
                        >
                          {revSourceData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--surface-soft)',
                            border: '1px solid var(--surface-accent)',
                            borderRadius: '12px',
                            color: 'var(--text-main)',
                          }}
                          formatter={(value: number, _name: string, props: { payload?: { raw?: number } }) => [
                            hasRevData && props?.payload?.raw != null
                              ? `${fmtRevenue(props.payload.raw)} (${value}%)`
                              : `${value}%`,
                            '',
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-4 mt-8">
                    {revSourceData.map((source) => (
                      <div key={source.name} className="flex items-center justify-between p-3 rounded-xl bg-surface-soft border border-surface-accent">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: source.color }} />
                          <span className="text-xs font-bold text-text-muted uppercase tracking-widest">{source.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-black text-text-main">{source.value}%</span>
                          {hasRevData && (
                            <p className="text-[9px] text-text-muted">{fmtRevenue(source.raw)}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── Risk & Behavior cards — invariate ── */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { title: 'Density Risk', zone: 'Main Floor VIP', value: '88%', risk: 'CRITICAL', color: 'text-red-500', bg: 'bg-red-500/10', icon: ShieldAlert, desc: 'Over capacity in Zone A' },
                  { title: 'Entry Flow', zone: 'Entrance 1', value: '12p/m', risk: 'STABLE', color: 'text-primary', bg: 'bg-primary/10', icon: Users, desc: 'Optimal processing speed' },
                  { title: 'Sobriety Avg', zone: 'Global Venue', value: '78%', risk: 'WATCH', color: 'text-orange-500', bg: 'bg-orange-500/10', icon: GlassWater, desc: 'Monitor Bar 3 area' },
                  { title: 'VIP Spend', zone: 'VIP Mezzanine', value: fmtRevenue(lp.avgSpend), risk: 'PREMIUM', color: 'text-fuchsia-500', bg: 'bg-fuchsia-500/10', icon: Star, desc: 'Avg spend per ticket' },
                ].map((metric, i) => (
                  <motion.div
                    key={i}
                    whileHover={{ y: -5 }}
                    className="glass p-6 rounded-[2rem] border border-surface-accent group relative overflow-hidden"
                  >
                    <div className={cn('absolute top-0 left-0 w-1 h-full', metric.color.replace('text-', 'bg-'))} />
                    <div className="flex justify-between items-start mb-6">
                      <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center border border-surface-accent', metric.bg, metric.color)}>
                        <metric.icon className="w-6 h-6" />
                      </div>
                      <div className="text-right">
                        <span className={cn('text-[0.6rem] font-black uppercase tracking-widest px-2 py-1 rounded-lg', metric.bg, metric.color)}>
                          {metric.risk}
                        </span>
                      </div>
                    </div>
                    <p className="text-[0.6875rem] text-text-muted uppercase font-bold tracking-widest mb-1">{metric.title}</p>
                    <h4 className="text-3xl font-black text-text-main tracking-tighter mb-2">{metric.value}</h4>
                    <p className="text-[10px] text-text-muted uppercase tracking-wider font-medium mb-4">{metric.zone}</p>
                    <div className="p-3 rounded-xl bg-surface-soft border border-surface-accent text-[10px] text-text-muted font-medium italic">
                      {metric.desc}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* ── Peak Hours Heatmap — dati reali dagli eventi pubblicati ── */}
              <div className="glass p-10 rounded-[3rem] border border-surface-accent">
                <div className="flex items-center justify-between mb-10">
                  <div>
                    <h3 className="text-2xl font-black text-text-main tracking-tight">Peak Hours Heatmap</h3>
                    <p className="text-sm text-text-muted">
                      {normalizedHeatmap
                        ? 'Distribuzione eventi per giorno e fascia oraria'
                        : 'Weekly occupancy density by hour'}
                    </p>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <span className="text-[0.6rem] font-bold text-text-muted uppercase tracking-widest">Low</span>
                      <div className="flex gap-1">
                        <div className="w-4 h-4 rounded bg-primary/10" />
                        <div className="w-4 h-4 rounded bg-primary/30" />
                        <div className="w-4 h-4 rounded bg-primary/60" />
                        <div className="w-4 h-4 rounded bg-primary" />
                      </div>
                      <span className="text-[0.6rem] font-bold text-text-muted uppercase tracking-widest">Peak</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-8 gap-4">
                  <div className="space-y-4 pt-8">
                    {['20:00', '22:00', '00:00', '02:00', '04:00'].map((time) => (
                      <div key={time} className="h-10 flex items-center text-[0.6rem] font-black text-text-muted uppercase tracking-widest">{time}</div>
                    ))}
                  </div>
                  {['LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB', 'DOM'].map((day, i) => (
                    <div key={day} className="space-y-4">
                      <div className="text-center text-[0.6875rem] font-black text-text-main tracking-widest mb-4">{day}</div>
                      {[0, 1, 2, 3, 4].map((slotIdx) => {
                        // Se abbiamo dati reali usiamo quelli, altrimenti pattern visivo
                        const intensity = normalizedHeatmap
                          ? normalizedHeatmap[slotIdx][i]
                          : (day === 'VEN' || day === 'SAB')
                            ? [0.2, 0.4, 0.8, 1, 0.6][slotIdx]
                            : [0.2, 0.4, 0.8, 1, 0.6][slotIdx] * 0.3;
                        const count = peakHeatmap ? peakHeatmap[slotIdx][i] : null;
                        return (
                          <motion.div
                            key={slotIdx}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: (i + slotIdx) * 0.04 }}
                            title={count != null ? `${count} event${count !== 1 ? 'i' : 'o'}` : undefined}
                            className="h-10 rounded-xl bg-primary transition-all hover:scale-110 cursor-pointer border border-surface-accent relative"
                            style={{ opacity: Math.max(intensity, 0.04) }}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
                {normalizedHeatmap && heatmaxVal === 1 && peakHeatmap?.flat().every(v => v === 0) && (
                  <p className="text-center text-xs text-text-muted mt-6 italic">
                    Nessun evento con orario definito — aggiungi un orario di inizio agli eventi per popolare la heatmap.
                  </p>
                )}
              </div>
            </motion.div>

          ) : (

            /* ══════════════════════════════════════
               FLOW TAB
            ══════════════════════════════════════ */
            <motion.div
              key="flow"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-10"
            >
              {/* Actionable Intelligence — invariata */}
              <div className="bg-gradient-to-br from-surface to-primary/10 rounded-[3rem] p-10 shadow-2xl relative overflow-hidden border border-surface-accent group">
                <div className="absolute top-0 right-0 w-1/2 h-full opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                  <Grid className="w-full h-full text-primary" />
                </div>
                <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-10">
                  <div className="flex-1 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className="px-4 py-1.5 bg-primary text-white rounded-full text-[0.6875rem] font-black uppercase tracking-widest shadow-lg shadow-primary/20 animate-pulse">
                        Live AI Engine
                      </div>
                      <h2 className="text-text-main text-3xl font-black tracking-tight">Real-time Actionable Intelligence</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-surface-soft border border-surface-accent p-6 rounded-[1.5rem] backdrop-blur-md hover:bg-surface-accent transition-all">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-secondary/20 flex items-center justify-center text-secondary">
                            <BarChart3 className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-text-main font-bold text-lg tracking-tight">Yield Optimization</p>
                            <p className="text-text-muted text-xs mt-1 leading-relaxed">VIP demand is 40% higher than average. Dynamic pricing shift +€50/bottle recommended for next 2 hours.</p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-surface-soft border border-surface-accent p-6 rounded-[1.5rem] backdrop-blur-md hover:bg-surface-accent transition-all">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                            <Users className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-text-main font-bold text-lg tracking-tight">Staff Reallocation</p>
                            <p className="text-text-muted text-xs mt-1 leading-relaxed">Entrance 2 queue exceeds 15 mins. Reallocate 2 floor staff to security check immediately.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <button className="flex items-center gap-3 bg-secondary text-white px-10 py-5 rounded-2xl text-sm font-black uppercase tracking-widest shadow-2xl shadow-secondary/30 hover:scale-105 active:scale-95 transition-all">
                    Execute All <Sparkles className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* ── Table Performance & Live Flux ── */}
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-12 lg:col-span-8 space-y-8">
                  <div className="flex items-end justify-between px-4">
                    <div>
                      <h3 className="text-2xl font-black text-text-main tracking-tight">Live Floor Performance</h3>
                      <p className="text-[0.6875rem] uppercase text-text-muted font-black tracking-widest mt-1">Real-time capacity & table state</p>
                    </div>
                    {/* Occupancy — DATO REALE */}
                    <div className="text-right">
                      {loading ? (
                        <Loader2 className="w-8 h-8 animate-spin text-primary/40" />
                      ) : (
                        <>
                          <span className="text-6xl font-black text-primary leading-none tracking-tighter">
                            {fmtPct(occupancyRate)}
                          </span>
                          <span className="block text-[0.6875rem] font-black text-text-muted uppercase mt-1">Occupancy Biglietti</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Table stats — DATI REALI */}
                  <div className="grid grid-cols-3 gap-6">
                    {loading ? (
                      <div className="col-span-3 py-8 flex justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-primary/40" />
                      </div>
                    ) : [
                      { icon: CalendarCheck, value: tablesTotal,    label: 'Total Tables', change: fmtNum(lp.eventsPublished) + ' eventi',  color: 'text-primary',    bg: 'bg-primary/10' },
                      { icon: Armchair,     value: tablesOccupied,  label: 'Occupied',     change: 'Busy',   color: 'text-secondary',  bg: 'bg-secondary/10' },
                      { icon: DoorOpen,     value: tablesAvail,     label: 'Available',    change: 'Open',   color: 'text-text-muted', bg: 'bg-surface-soft' },
                    ].map((stat, i) => (
                      <div key={i} className="glass p-8 rounded-[2rem] border border-surface-accent relative overflow-hidden group">
                        <div className={cn('absolute top-0 right-0 w-20 h-20 rounded-full blur-3xl -mr-10 -mt-10 opacity-20', stat.bg.replace('/10', ''))} />
                        <div className="flex justify-between items-center mb-6">
                          <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center border border-surface-accent', stat.bg, stat.color)}>
                            <stat.icon className="w-6 h-6" />
                          </div>
                          <span className={cn('text-[0.6rem] font-black px-2 py-1 rounded-lg uppercase tracking-widest', stat.bg, stat.color)}>{stat.change}</span>
                        </div>
                        <p className="text-5xl font-black text-text-main tracking-tighter">{stat.value}</p>
                        <p className="text-[0.6875rem] font-black uppercase text-text-muted tracking-widest mt-2">{stat.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Venue Energy Flux — invariata */}
                  <div className="glass p-10 rounded-[2.5rem] border border-surface-accent">
                    <div className="flex justify-between items-center mb-8">
                      <div>
                        <h4 className="text-lg font-black text-text-main tracking-tight uppercase">Venue Energy Flux</h4>
                        <p className="text-xs text-text-muted font-bold uppercase tracking-widest">Real-time crowd dynamics</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-black text-secondary uppercase tracking-widest">Peak Expected at 00:30</span>
                      </div>
                    </div>
                    <div className="relative w-full h-4 bg-surface-soft rounded-full overflow-hidden mb-10 shadow-inner">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.round((lp.occupancyRate ?? 0.84) * 100)}%` }}
                        transition={{ duration: 1.5, ease: 'easeOut' }}
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary via-secondary to-fuchsia-500 shadow-[0_0_20px_rgba(0,242,255,0.3)]"
                      />
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                      {[
                        { icon: UserPlus,  label: 'Peak Inflow',  value: '18',                              unit: 'guests/min', color: 'text-primary' },
                        { icon: Clock,     label: 'Avg Dwell',    value: '142',                             unit: 'mins',       color: 'text-text-main' },
                        { icon: Grid,      label: 'Active Staff', value: fmtNum(lp.activeStaff, '—'),       unit: 'persone',    color: 'text-text-main' },
                        { icon: Zap,       label: 'Occupancy',    value: fmtPct(occupancyRate),             unit: 'High',       color: 'text-secondary' },
                      ].map((item, i) => (
                        <div key={i} className="space-y-2">
                          <div className="flex items-center gap-2 text-text-muted">
                            <item.icon className={cn('w-4 h-4', item.color)} />
                            <span className="text-[0.6rem] font-black uppercase tracking-widest">{item.label}</span>
                          </div>
                          <p className="text-2xl font-black text-text-main tracking-tight">
                            {item.value} <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{item.unit}</span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Risk & Anomalies — invariata */}
                <div className="col-span-12 lg:col-span-4 space-y-8">
                  <div className="px-4">
                    <h3 className="text-2xl font-black text-text-main tracking-tight">Risk & Anomalies</h3>
                    <p className="text-[0.6875rem] uppercase text-text-muted font-black tracking-widest mt-1">Behavioral intelligence</p>
                  </div>
                  <div className="glass rounded-[2.5rem] p-8 border border-surface-accent space-y-6">
                    {[
                      { icon: UserMinus, label: 'No-show Rate',  value: '4.2%',  change: '+0.8%', color: 'text-red-500',    sub: 'Past 7 days avg' },
                      { icon: XCircle,   label: 'Cancellations', value: '12',    change: '-2.1%', color: 'text-primary',    sub: 'Within 24hrs notice' },
                      { icon: Timer,     label: 'Prime Stay',    value: '118m',  change: 'Stable', color: 'text-text-muted', sub: 'Evening prime time' },
                      { icon: DollarSign,label: 'Avg Spend',     value: fmtRevenue(lp.avgSpend), change: '+5.4%', color: 'text-primary', sub: 'Per ticket' },
                      { icon: Gauge,     label: 'Entry Velocity',value: '18p/m', change: 'Stable', color: 'text-text-muted', sub: 'Main entrance flow' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-surface-soft border border-surface-accent hover:bg-surface-accent transition-all group">
                        <div className="flex items-center gap-4">
                          <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center border border-surface-accent group-hover:scale-110 transition-transform', item.color === 'text-red-500' ? 'bg-red-500/10' : 'bg-surface-soft')}>
                            <item.icon className={cn('w-6 h-6', item.color)} />
                          </div>
                          <div>
                            <p className="text-sm font-black text-text-main uppercase tracking-tight">{item.label}</p>
                            <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">{item.sub}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={cn('text-xl font-black', item.color === 'text-red-500' ? 'text-red-500' : 'text-text-main')}>{item.value}</p>
                          <span className={cn('text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-widest',
                            item.change.startsWith('+') ? 'text-red-500 bg-red-500/10'
                            : item.change.startsWith('-') ? 'text-primary bg-primary/10'
                            : 'text-text-muted bg-surface-soft'
                          )}>{item.change}</span>
                        </div>
                      </div>
                    ))}
                    <div className="pt-6 mt-6 border-t border-surface-accent">
                      <div className="flex items-end gap-1.5 h-20 mb-4">
                        {[1, 2, 3, 4, 3.5, 3, 2, 1.5, 2.5, 4, 5, 3].map((h, idx) => (
                          <div
                            key={idx}
                            className={cn('flex-1 rounded-t-lg transition-all', idx === 10 ? 'bg-secondary shadow-[0_0_10px_rgba(112,0,255,0.5)]' : 'bg-surface-accent')}
                            style={{ height: `${h * 20}%` }}
                          />
                        ))}
                      </div>
                      <p className="text-center text-[0.6rem] text-text-muted font-black uppercase tracking-widest">Live Occupancy Flux (Last 60 mins)</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Weekly Revenue Delta — DATI REALI ── */}
              <div className="glass rounded-[3rem] p-10 border border-surface-accent grid grid-cols-1 lg:grid-cols-3 gap-12 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-primary/5 to-transparent pointer-events-none" />

                <div className="space-y-6 relative z-10">
                  <p className="text-[0.6875rem] font-black uppercase tracking-widest text-text-muted">Weekly Revenue</p>
                  {loading ? (
                    <Loader2 className="w-8 h-8 animate-spin text-primary/40" />
                  ) : (
                    <>
                      <div className="flex items-baseline gap-2">
                        <h4 className="text-6xl font-black text-text-main tracking-tighter">
                          {weeklyRevenue != null
                            ? `€${Math.round(weeklyRevenue / 1000)}k`
                            : '—'}
                        </h4>
                        <span className="text-xl font-bold text-primary">EUR</span>
                      </div>
                      <div className="flex items-center gap-3 text-primary font-black bg-primary/10 w-fit px-4 py-2 rounded-xl border border-primary/20">
                        <TrendingUp className="w-5 h-5" />
                        <span className="text-sm uppercase tracking-widest">Snapshot settimanale</span>
                      </div>
                    </>
                  )}
                  <p className="text-xs text-text-muted leading-relaxed font-medium">
                    Revenue aggregata dai ticket venduti nella settimana corrente.
                    Il dato si aggiorna automaticamente ogni lunedì.
                  </p>
                </div>

                {/* Bar chart — DATI REALI: ultimi 7 daily snapshot */}
                <div className="lg:col-span-2 relative h-48 flex items-end gap-4 relative z-10">
                  {loading ? (
                    <div className="w-full flex items-center justify-center">
                      <Loader2 className="w-6 h-6 animate-spin text-primary/40" />
                    </div>
                  ) : weekBarData.length === 0 ? (
                    <div className="w-full flex items-center justify-center text-text-muted text-sm font-bold uppercase tracking-widest opacity-50">
                      Nessun dato
                    </div>
                  ) : (
                    weekBarData.map((d, i) => {
                      const heightPct = maxWeekBar > 0 ? (d.value / maxWeekBar) * 100 : 0;
                      return (
                        <div key={i} className="flex-1 group/bar relative">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${heightPct}%` }}
                            transition={{ delay: i * 0.08, duration: 0.8 }}
                            className={cn(
                              'w-full rounded-2xl transition-all duration-500 relative',
                              d.isLast
                                ? 'bg-gradient-to-t from-secondary to-fuchsia-500 shadow-2xl shadow-secondary/40'
                                : 'bg-surface-accent hover:bg-surface-accent/80'
                            )}
                          >
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-surface-soft text-text-main text-[10px] font-black px-3 py-1.5 rounded-lg whitespace-nowrap transition-all border border-surface-accent shadow-2xl">
                              €{d.value}k
                            </div>
                          </motion.div>
                          <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[0.6rem] font-black text-text-muted uppercase tracking-widest">
                            {d.day.slice(0, 3)}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FAB */}
      <button className="fixed bottom-10 right-10 w-16 h-16 bg-gradient-to-br from-secondary to-fuchsia-600 text-white rounded-full shadow-2xl shadow-secondary/40 flex items-center justify-center transition-transform hover:scale-110 active:scale-95 z-50 group">
        <Zap className="w-8 h-8 group-hover:rotate-12 transition-transform" />
      </button>
    </div>
  );
};
