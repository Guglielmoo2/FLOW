import React, { useEffect, useRef, useState } from 'react';
import {
  TrendingUp,
  Users,
  DollarSign,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  MoreHorizontal,
  MessageSquare,
  Send,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from 'lucide-react';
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
} from 'recharts';
import { TopBar } from '../components/TopBar';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { useVenue } from '../context/VenueContext';
import { analyticsService } from '../shared/data/analytics';
import { messagesService } from '../shared/data/messages';
import type { AnalyticsSnapshot, Conversation, Message } from '../shared/domain/types';

// ── Chart mock data (Analytics Milestone A6) ──────────────────────────────────

const data = [
  { name: '18:00', revenue: 4000, costs: 2400 },
  { name: '19:00', revenue: 3000, costs: 1398 },
  { name: '20:00', revenue: 2000, costs: 9800 },
  { name: '21:00', revenue: 2780, costs: 3908 },
  { name: '22:00', revenue: 1890, costs: 4800 },
  { name: '23:00', revenue: 2390, costs: 3800 },
  { name: '00:00', revenue: 3490, costs: 4300 },
];

const barData = [
  { name: 'Mon', value: 400 },
  { name: 'Tue', value: 300 },
  { name: 'Wed', value: 200 },
  { name: 'Thu', value: 278 },
  { name: 'Fri', value: 189 },
  { name: 'Sat', value: 239 },
  { name: 'Sun', value: 349 },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass p-4 rounded-xl border border-white/10 shadow-2xl backdrop-blur-xl">
        <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-2">{label}</p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-8">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-xs text-text-muted font-medium">{entry.name}</span>
              </div>
              <span className="text-xs font-bold text-text-main">${entry.value.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

// ── MessagesPanel — real customer messages ────────────────────────────────────

const MessagesPanel: React.FC<{ venueId: string }> = ({ venueId }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await messagesService.listVenueConversations(venueId);
      setConversations(data);
    } catch {
      setError('Impossibile caricare i messaggi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [venueId]);

  const openConversation = async (conv: Conversation) => {
    setActiveConv(conv);
    setMessages([]);
    setMsgLoading(true);
    try {
      const msgs = await messagesService.listMessages(conv.id);
      setMessages(msgs);
      messagesService.markAsRead(conv.id).catch(() => null);
      setConversations((prev) =>
        prev.map((c) => c.id === conv.id ? { ...c, unreadCount: 0 } : c)
      );
    } catch {
      // messages area empty
    } finally {
      setMsgLoading(false);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!activeConv || !replyText.trim() || sending) return;
    const body = replyText.trim();
    setReplyText('');
    setSending(true);
    try {
      const msg = await messagesService.sendMessage({ conversationId: activeConv.id, body });
      setMessages((prev) => [...prev, msg]);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id ? { ...c, lastMessageBody: body, lastMessageAt: msg.createdAt } : c
        )
      );
    } catch {
      setReplyText(body);
    } finally {
      setSending(false);
    }
  };

  const getInitial = (name?: string) => (name ?? '?')[0].toUpperCase();

  // ── Chat view ──────────────────────────────────────────────────────────────
  if (activeConv) {
    return (
      <div className="flex flex-col h-full">
        {/* Chat header */}
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-surface-accent">
          <button
            onClick={() => setActiveConv(null)}
            className="p-1.5 rounded-lg hover:bg-surface-soft text-text-muted transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-[11px] font-bold text-primary flex-shrink-0">
            {activeConv.userAvatarUrl
              ? <img src={activeConv.userAvatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
              : getInitial(activeConv.userName)
            }
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-text-main truncate">{activeConv.userName ?? 'Utente'}</p>
            <p className="text-[10px] text-text-muted truncate">{activeConv.userEmail ?? ''}</p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 mb-4 pr-1">
          {msgLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
              <MessageSquare className="w-8 h-8 text-text-muted opacity-20" />
              <p className="text-xs text-text-muted italic">Nessun messaggio ancora.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isVenue = msg.senderId !== activeConv.userId;
              return (
                <div key={msg.id} className={cn('flex gap-2', isVenue ? 'flex-row-reverse' : 'flex-row')}>
                  <div className={cn(
                    'p-3 rounded-2xl text-sm max-w-[80%]',
                    isVenue
                      ? 'bg-primary/20 border border-primary/10 rounded-tr-none'
                      : 'bg-surface-soft border border-surface-accent rounded-tl-none'
                  )}>
                    <p className={isVenue ? 'text-text-main' : 'text-text-muted'}>{msg.body}</p>
                    <p className={cn(
                      'text-[9px] mt-1 opacity-50',
                      isVenue ? 'text-primary text-right' : 'text-text-muted'
                    )}>
                      {new Date(msg.createdAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Reply input */}
        <div className="relative">
          <input
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder="Rispondi al cliente..."
            className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 pl-4 pr-12 text-sm text-text-main focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
          <button
            onClick={handleSend}
            disabled={!replyText.trim() || sending}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-primary text-white hover:opacity-90 transition-all disabled:opacity-40"
          >
            {sending
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Send className="w-4 h-4" />
            }
          </button>
        </div>
      </div>
    );
  }

  // ── Conversation list ──────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
        </div>
      ) : error ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
          <AlertCircle className="w-6 h-6 text-red-400 opacity-60" />
          <p className="text-xs text-text-muted">{error}</p>
          <button onClick={loadConversations} className="text-xs text-primary font-semibold hover:underline">
            Riprova
          </button>
        </div>
      ) : conversations.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
          <MessageSquare className="w-8 h-8 text-text-muted opacity-20" />
          <p className="text-xs text-text-muted italic">Nessun messaggio ricevuto ancora.</p>
          <p className="text-[10px] text-text-muted opacity-60">
            I clienti possono scrivervi dall'app FLOW.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-1 pr-1">
          {conversations.map((conv) => {
            const hasUnread = (conv.unreadCount ?? 0) > 0;
            return (
              <button
                key={conv.id}
                onClick={() => openConversation(conv)}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-surface-soft transition-colors text-left"
              >
                <div className="w-9 h-9 rounded-full bg-primary/20 flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-primary border border-primary/20">
                  {conv.userAvatarUrl
                    ? <img src={conv.userAvatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
                    : (conv.userName ?? '?')[0].toUpperCase()
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <p className={cn(
                      'text-sm font-bold truncate',
                      hasUnread ? 'text-text-main' : 'text-text-muted'
                    )}>
                      {conv.userName ?? 'Utente'}
                    </p>
                    {conv.lastMessageAt && (
                      <span className={cn(
                        'text-[10px] flex-shrink-0 ml-2',
                        hasUnread ? 'text-primary' : 'text-text-muted opacity-50'
                      )}>
                        {new Date(conv.lastMessageAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between items-center mt-0.5">
                    <p className={cn(
                      'text-xs truncate pr-2',
                      hasUnread ? 'text-text-muted font-medium' : 'text-text-muted opacity-60'
                    )}>
                      {conv.lastMessageBody ?? <span className="italic">Nessun messaggio</span>}
                    </p>
                    {hasUnread && (
                      <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 shadow-[0_0_6px_var(--primary)]" />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── Dashboard ─────────────────────────────────────────────────────────────────

export const Dashboard: React.FC = () => {
  const { selectedVenue } = useVenue();
  const [snapshot, setSnapshot] = useState<AnalyticsSnapshot | null>(null);
  const [chatTab, setChatTab] = useState<'team' | 'messages'>('team');

  useEffect(() => {
    if (!selectedVenue?.id) return;
    analyticsService.getLatest(selectedVenue.id, 'daily').then(setSnapshot).catch(console.error);
  }, [selectedVenue?.id]);

  // Reset to team tab when venue changes
  useEffect(() => {
    setChatTab('team');
  }, [selectedVenue?.id]);

  const payload = snapshot?.payloadJson ?? {};
  const totalRevenue = payload.totalRevenue != null ? `€${Number(payload.totalRevenue).toLocaleString()}` : '—';
  const occupancyRate = payload.occupancyRate != null ? `${Math.round(Number(payload.occupancyRate) * 100)}%` : '—';
  const avgSpend = payload.avgSpend != null ? `€${Number(payload.avgSpend).toFixed(0)}` : '—';

  const metrics = [
    { label: 'Total Revenue',  value: totalRevenue,  change: 12.5, trend: 'up'      as const, icon: DollarSign },
    { label: 'Avg. Occupancy', value: occupancyRate, change: -2.4, trend: 'down'    as const, icon: Users },
    { label: 'Avg. Spend',     value: avgSpend,      change: 4,    trend: 'up'      as const, icon: Users },
    { label: 'Peak Time',      value: '22:45',       change: 0,    trend: 'neutral' as const, icon: Clock },
  ];

  return (
    <div className="flex-1 min-h-screen bg-surface transition-colors duration-500">
      <TopBar
        title={`${selectedVenue?.name || 'Venue'} Overview`}
        subtitle={`Real-time performance metrics and insights for ${selectedVenue?.name || 'your venue'}`}
      />

      <main className="p-8 max-w-7xl mx-auto space-y-8">
        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {metrics.map((metric, index) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass p-6 rounded-2xl border border-surface-accent relative group overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-primary/10 transition-all" />
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-surface-soft flex items-center justify-center border border-surface-accent">
                  <metric.icon className="w-5 h-5 text-primary" />
                </div>
                <div className={cn(
                  'flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg',
                  metric.trend === 'up'   ? 'text-green-500 bg-green-500/10' :
                  metric.trend === 'down' ? 'text-red-500 bg-red-500/10' :
                                            'text-text-muted bg-text-muted/10'
                )}>
                  {metric.trend === 'up'   ? <ArrowUpRight className="w-3 h-3" /> :
                   metric.trend === 'down' ? <ArrowDownRight className="w-3 h-3" /> : null}
                  {metric.change !== 0 ? `${Math.abs(metric.change)}%` : 'Stable'}
                </div>
              </div>
              <p className="text-sm text-text-muted font-medium">{metric.label}</p>
              <h3 className="text-2xl font-bold text-text-main mt-1">{metric.value}</h3>
            </motion.div>
          ))}
        </div>

        {/* Charts + Chat panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── Charts ────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-2 glass p-8 rounded-2xl border border-surface-accent">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-xl font-bold text-text-main">Revenue vs Operating Costs</h3>
                <p className="text-sm text-text-muted">Hourly performance tracking</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-primary shadow-[0_0_10px_var(--primary)]" />
                  <span className="text-xs text-text-muted font-medium">Revenue</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-secondary shadow-[0_0_10px_var(--secondary)]" />
                  <span className="text-xs text-text-muted font-medium">Costs</span>
                </div>
                <button className="p-2 rounded-lg hover:bg-surface-soft text-text-muted transition-colors">
                  <MoreHorizontal className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="var(--primary)"   stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--primary)"   stopOpacity={0}   />
                    </linearGradient>
                    <linearGradient id="colorCosts" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="var(--secondary)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--secondary)" stopOpacity={0}   />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-accent)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} dy={10} fontWeight="bold" />
                  <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} fontWeight="bold" />
                  <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--surface-accent)', strokeWidth: 2 }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="var(--primary)"   strokeWidth={4} fillOpacity={1} fill="url(#colorRevenue)" activeDot={{ r: 6, strokeWidth: 0, fill: 'var(--primary)' }} />
                  <Area type="monotone" dataKey="costs"   name="Costs"   stroke="var(--secondary)" strokeWidth={4} fillOpacity={1} fill="url(#colorCosts)"   activeDot={{ r: 6, strokeWidth: 0, fill: 'var(--secondary)' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="p-6 rounded-2xl bg-surface-soft border border-surface-accent">
                <div className="flex items-center justify-between mb-6">
                  <h4 className="text-sm font-bold text-text-main uppercase tracking-widest">Weekly Performance</h4>
                  <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg uppercase tracking-widest">Live</span>
                </div>
                <div className="h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <XAxis dataKey="name" hide />
                      <Tooltip
                        cursor={{ fill: 'var(--surface-accent)' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="glass px-3 py-2 rounded-lg border border-surface-accent">
                                <p className="text-[10px] font-bold text-text-main">${payload[0].value}k</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="value" radius={[4, 4, 4, 4]}>
                        {barData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={index === barData.length - 1 ? 'var(--primary)' : 'var(--surface-accent)'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-surface-soft border border-surface-accent flex flex-col justify-center">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center text-primary">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Projected Revenue</p>
                    <p className="text-2xl font-bold text-text-main">$1.4M</p>
                  </div>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  Based on current booking velocity and historical data for{' '}
                  <span className="text-primary font-bold">{selectedVenue?.name}</span>, we project a 15% increase in month-over-month performance.
                </p>
              </div>
            </div>
          </div>

          {/* ── Chat / Messages panel ──────────────────────────────────────────── */}
          <div className="glass p-6 rounded-2xl border border-surface-accent flex flex-col" style={{ minHeight: 600 }}>

            {/* Tab switcher */}
            <div className="flex gap-1 mb-6 bg-surface-soft rounded-xl p-1 border border-surface-accent">
              <button
                onClick={() => setChatTab('team')}
                className={cn(
                  'flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all',
                  chatTab === 'team'
                    ? 'bg-primary text-white shadow-[0_0_12px_var(--primary)] shadow-sm'
                    : 'text-text-muted hover:text-text-main'
                )}
              >
                Chat team
              </button>
              <button
                onClick={() => setChatTab('messages')}
                className={cn(
                  'flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all',
                  chatTab === 'messages'
                    ? 'bg-primary text-white shadow-[0_0_12px_var(--primary)] shadow-sm'
                    : 'text-text-muted hover:text-text-main'
                )}
              >
                Messaggi
              </button>
            </div>

            {/* ── Team Chat (mock — Milestone B2) ─────────────────────────────── */}
            {chatTab === 'team' && (
              <>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-base font-bold text-text-main">Team Chat</h3>
                    <p className="text-xs text-text-muted">Active operations channel</p>
                  </div>
                  <div className="flex -space-x-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="w-8 h-8 rounded-full border-2 border-surface bg-surface-soft flex items-center justify-center text-[10px] font-bold text-text-main">
                        {String.fromCharCode(64 + i)}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto pr-2 no-scrollbar mb-6">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-primary">JD</div>
                    <div className="p-3 rounded-2xl rounded-tl-none bg-surface-soft border border-surface-accent text-sm">
                      <p className="font-bold text-xs text-primary mb-1">John Doe</p>
                      <p className="text-text-muted">VIP Table 4 is requesting bottle service. Can someone assist?</p>
                      <p className="text-[10px] text-text-muted opacity-50 mt-2">22:41</p>
                    </div>
                  </div>
                  <div className="flex gap-3 flex-row-reverse">
                    <div className="w-8 h-8 rounded-full bg-secondary/20 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-secondary">ME</div>
                    <div className="p-3 rounded-2xl rounded-tr-none bg-primary/20 border border-primary/10 text-sm">
                      <p className="text-text-main">On it. Heading there now with the 1942.</p>
                      <p className="text-[10px] text-primary/60 mt-2 text-right">22:42</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-400/20 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-green-400">AM</div>
                    <div className="p-3 rounded-2xl rounded-tl-none bg-surface-soft border border-surface-accent text-sm">
                      <p className="font-bold text-xs text-green-500 mb-1">Alice Miller</p>
                      <p className="text-text-muted">Front entrance queue is growing. Opening lane 3.</p>
                      <p className="text-[10px] text-text-muted opacity-50 mt-2">22:45</p>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 pl-4 pr-12 text-sm text-text-main focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  />
                  <button className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-primary text-white hover:opacity-90 transition-all">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {/* ── Customer Messages (real data) ─────────────────────────────── */}
            {chatTab === 'messages' && selectedVenue?.id && (
              <MessagesPanel venueId={selectedVenue.id} />
            )}
            {chatTab === 'messages' && !selectedVenue?.id && (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-xs text-text-muted italic">Seleziona un venue.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
