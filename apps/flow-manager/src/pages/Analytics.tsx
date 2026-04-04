import React, { useState } from 'react';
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
  Heart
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
  Pie
} from 'recharts';

export const Analytics: React.FC = () => {
  const { selectedVenue } = useVenue();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'flow'>('overview');

  const revenueSourceData = [
    { name: 'PR Bookings', value: 65, color: 'var(--primary)' },
    { name: 'Organic', value: 25, color: 'var(--secondary)' },
    { name: 'FLOW App', value: 10, color: 'var(--tertiary)' },
  ];

  const attendanceTrendData = [
    { time: '18:00', visitors: 120, energy: 30 },
    { time: '20:00', visitors: 450, energy: 55 },
    { time: '22:00', visitors: 890, energy: 85 },
    { time: '00:00', visitors: 1200, energy: 98 },
    { time: '02:00', visitors: 750, energy: 70 },
    { time: '04:00', visitors: 300, energy: 40 },
  ];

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
              "px-8 py-2 rounded-full text-[0.6875rem] uppercase font-black tracking-widest transition-all duration-300",
              activeTab === 'overview' ? "bg-primary text-white shadow-lg shadow-primary/30" : "text-text-muted hover:text-text-main"
            )}
          >
            Overview
          </button>
          <button 
            onClick={() => setActiveTab('flow')}
            className={cn(
              "px-8 py-2 rounded-full text-[0.6875rem] uppercase font-black tracking-widest transition-all duration-300",
              activeTab === 'flow' ? "bg-primary text-white shadow-lg shadow-primary/30" : "text-text-muted hover:text-text-main"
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
        <AnimatePresence mode="wait">
          {activeTab === 'overview' ? (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-10"
            >
              {/* Main Financials & AI */}
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="glass p-8 rounded-[2.5rem] border-l-8 border-primary relative overflow-hidden group">
                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-all"></div>
                    <div className="flex justify-between items-start mb-8">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                        <DollarSign className="w-6 h-6" />
                      </div>
                      <div className="text-right">
                        <span className="px-3 py-1 bg-green-500/10 text-green-500 text-[0.6875rem] font-black rounded-full border border-green-500/20">+24.5%</span>
                        <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest mt-1">vs last month</p>
                      </div>
                    </div>
                    <p className="text-[0.6875rem] uppercase tracking-widest text-text-muted font-bold mb-1">Total Revenue</p>
                    <h2 className="text-6xl font-black text-text-main tracking-tighter leading-none mb-4">€142,800</h2>
                    <div className="flex items-center gap-4 mt-8 pt-8 border-t border-surface-accent">
                      <div className="flex-1">
                        <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest mb-1">Target Progress</p>
                        <div className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: '82%' }}></div>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-text-main">82%</span>
                    </div>
                  </div>

                  <div className="glass p-8 rounded-[2.5rem] border-l-8 border-secondary relative overflow-hidden group">
                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-secondary/5 rounded-full blur-3xl group-hover:bg-secondary/10 transition-all"></div>
                    <div className="flex justify-between items-start mb-8">
                      <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary border border-secondary/20">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div className="text-right">
                        <span className="px-3 py-1 bg-secondary/10 text-secondary text-[0.6875rem] font-black rounded-full border border-secondary/20">+12.8%</span>
                        <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest mt-1">vs last month</p>
                      </div>
                    </div>
                    <p className="text-[0.6875rem] uppercase tracking-widest text-text-muted font-bold mb-1">Net Profit</p>
                    <h2 className="text-6xl font-black text-text-main tracking-tighter leading-none mb-4">€48,220</h2>
                    <div className="flex items-center gap-4 mt-8 pt-8 border-t border-surface-accent">
                      <div className="flex-1">
                        <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest mb-1">Profit Margin</p>
                        <div className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden">
                          <div className="h-full bg-secondary rounded-full" style={{ width: '34%' }}></div>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-text-main">34%</span>
                    </div>
                  </div>
                </div>

                {/* AI Insight Panel */}
                <div 
                  onClick={() => navigate('/ai-insights')}
                  className="col-span-12 lg:col-span-4 bg-gradient-to-br from-surface to-surface-soft p-8 rounded-[2.5rem] text-text-main cursor-pointer hover:scale-[1.02] transition-all shadow-2xl border border-surface-accent group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[100px] -mr-32 -mt-32 group-hover:bg-primary/20 transition-all"></div>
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

              {/* Data Distribution & Trends */}
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-12 lg:col-span-8 glass p-8 rounded-[2.5rem] border border-surface-accent">
                  <div className="flex items-center justify-between mb-10">
                    <div>
                      <h3 className="text-2xl font-black text-text-main tracking-tight">Attendance & Energy Trends</h3>
                      <p className="text-sm text-text-muted">Correlation between visitor volume and venue energy</p>
                    </div>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-primary"></div>
                        <span className="text-[0.6rem] font-bold text-text-muted uppercase tracking-widest">Visitors</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-secondary"></div>
                        <span className="text-[0.6rem] font-bold text-text-muted uppercase tracking-widest">Energy</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={attendanceTrendData}>
                        <defs>
                          <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--secondary)" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="var(--secondary)" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-accent)" vertical={false} />
                        <XAxis 
                          dataKey="time" 
                          stroke="var(--text-muted)" 
                          fontSize={10} 
                          tickLine={false} 
                          axisLine={false}
                          tick={{ fontWeight: 'bold' }}
                        />
                        <YAxis hide />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'var(--surface-soft)', 
                            border: '1px solid var(--surface-accent)', 
                            borderRadius: '12px',
                            color: 'var(--text-main)'
                          }}
                          itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="visitors" 
                          stroke="var(--primary)" 
                          strokeWidth={4}
                          fillOpacity={1} 
                          fill="url(#colorVisitors)" 
                        />
                        <Area 
                          type="monotone" 
                          dataKey="energy" 
                          stroke="var(--secondary)" 
                          strokeWidth={4}
                          fillOpacity={1} 
                          fill="url(#colorEnergy)" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="col-span-12 lg:col-span-4 glass p-8 rounded-[2.5rem] border border-surface-accent flex flex-col">
                  <h3 className="text-xl font-black text-text-main tracking-tight mb-2">Revenue Sources</h3>
                  <p className="text-xs text-text-muted mb-8 uppercase tracking-widest font-bold">Booking channel distribution</p>
                  
                  <div className="flex-1 flex items-center justify-center relative">
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <p className="text-[0.6rem] text-text-muted uppercase font-bold tracking-widest">Total</p>
                      <p className="text-3xl font-black text-text-main">€142k</p>
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={revenueSourceData}
                          cx="50%"
                          cy="50%"
                          innerRadius={70}
                          outerRadius={90}
                          paddingAngle={8}
                          dataKey="value"
                        >
                          {revenueSourceData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'var(--surface-soft)', 
                            border: '1px solid var(--surface-accent)', 
                            borderRadius: '12px',
                            color: 'var(--text-main)'
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-4 mt-8">
                    {revenueSourceData.map((source) => (
                      <div key={source.name} className="flex items-center justify-between p-3 rounded-xl bg-surface-soft border border-surface-accent">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: source.color }}></div>
                          <span className="text-xs font-bold text-text-muted uppercase tracking-widest">{source.name}</span>
                        </div>
                        <span className="text-sm font-black text-text-main">{source.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Risk & Behavior Heatmap Style */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { title: 'Density Risk', zone: 'Main Floor VIP', value: '88%', risk: 'CRITICAL', color: 'text-red-500', bg: 'bg-red-500/10', icon: ShieldAlert, desc: 'Over capacity in Zone A' },
                  { title: 'Entry Flow', zone: 'Entrance 1', value: '12p/m', risk: 'STABLE', color: 'text-primary', bg: 'bg-primary/10', icon: Users, desc: 'Optimal processing speed' },
                  { title: 'Sobriety Avg', zone: 'Global Venue', value: '78%', risk: 'WATCH', color: 'text-orange-500', bg: 'bg-orange-500/10', icon: GlassWater, desc: 'Monitor Bar 3 area' },
                  { title: 'VIP Spend', zone: 'VIP Mezzanine', value: '€420', risk: 'PREMIUM', color: 'text-fuchsia-500', bg: 'bg-fuchsia-500/10', icon: Star, desc: 'Record high for Saturday' },
                ].map((metric, i) => (
                  <motion.div 
                    key={i}
                    whileHover={{ y: -5 }}
                    className="glass p-6 rounded-[2rem] border border-surface-accent group relative overflow-hidden"
                  >
                    <div className={cn("absolute top-0 left-0 w-1 h-full", metric.color.replace('text-', 'bg-'))}></div>
                    <div className="flex justify-between items-start mb-6">
                      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center border border-surface-accent", metric.bg, metric.color)}>
                        <metric.icon className="w-6 h-6" />
                      </div>
                      <div className="text-right">
                        <span className={cn("text-[0.6rem] font-black uppercase tracking-widest px-2 py-1 rounded-lg", metric.bg, metric.color)}>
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

              {/* Peak Hours Heatmap */}
              <div className="glass p-10 rounded-[3rem] border border-surface-accent">
                <div className="flex items-center justify-between mb-10">
                  <div>
                    <h3 className="text-2xl font-black text-text-main tracking-tight">Peak Hours Heatmap</h3>
                    <p className="text-sm text-text-muted">Weekly occupancy density by hour</p>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <span className="text-[0.6rem] font-bold text-text-muted uppercase tracking-widest">Low</span>
                      <div className="flex gap-1">
                        <div className="w-4 h-4 rounded bg-primary/10"></div>
                        <div className="w-4 h-4 rounded bg-primary/30"></div>
                        <div className="w-4 h-4 rounded bg-primary/60"></div>
                        <div className="w-4 h-4 rounded bg-primary"></div>
                      </div>
                      <span className="text-[0.6rem] font-bold text-text-muted uppercase tracking-widest">Peak</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-8 gap-4">
                  <div className="space-y-4 pt-8">
                    {['20:00', '22:00', '00:00', '02:00', '04:00'].map(time => (
                      <div key={time} className="h-10 flex items-center text-[0.6rem] font-black text-text-muted uppercase tracking-widest">{time}</div>
                    ))}
                  </div>
                  {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((day, i) => (
                    <div key={day} className="space-y-4">
                      <div className="text-center text-[0.6875rem] font-black text-text-main tracking-widest mb-4">{day}</div>
                      {[0.2, 0.4, 0.8, 1, 0.6].map((opacity, j) => (
                        <motion.div 
                          key={j}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: (i + j) * 0.05 }}
                          className="h-10 rounded-xl bg-primary transition-all hover:scale-110 cursor-pointer border border-surface-accent"
                          style={{ opacity: day === 'FRI' || day === 'SAT' ? opacity : opacity * 0.5 }}
                        ></motion.div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="flow"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-10"
            >
              {/* Actionable Intelligence - Enhanced */}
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

              {/* Table Performance & Live Flux */}
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-12 lg:col-span-8 space-y-8">
                  <div className="flex items-end justify-between px-4">
                    <div>
                      <h3 className="text-2xl font-black text-text-main tracking-tight">Live Floor Performance</h3>
                      <p className="text-[0.6875rem] uppercase text-text-muted font-black tracking-widest mt-1">Real-time capacity & table state</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-6xl font-black text-primary leading-none tracking-tighter">84%</span>
                        <span className="block text-[0.6875rem] font-black text-text-muted uppercase mt-1">Occupancy</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-6">
                    {[
                      { icon: CalendarCheck, value: 42, label: 'Booked', change: '+12%', color: 'text-primary', bg: 'bg-primary/10' },
                      { icon: Armchair, value: 28, label: 'Occupied', change: 'Busy', color: 'text-secondary', bg: 'bg-secondary/10' },
                      { icon: DoorOpen, value: 14, label: 'Available', change: 'Open', color: 'text-text-muted', bg: 'bg-surface-soft' },
                    ].map((stat, i) => (
                      <div key={i} className="glass p-8 rounded-[2rem] border border-surface-accent relative overflow-hidden group">
                        <div className={cn("absolute top-0 right-0 w-20 h-20 rounded-full blur-3xl -mr-10 -mt-10 opacity-20", stat.bg.replace('/10', ''))}></div>
                        <div className="flex justify-between items-center mb-6">
                          <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center border border-surface-accent", stat.bg, stat.color)}>
                            <stat.icon className="w-6 h-6" />
                          </div>
                          <span className={cn("text-[0.6rem] font-black px-2 py-1 rounded-lg uppercase tracking-widest", stat.bg, stat.color)}>{stat.change}</span>
                        </div>
                        <p className="text-5xl font-black text-text-main tracking-tighter">{stat.value}</p>
                        <p className="text-[0.6875rem] font-black uppercase text-text-muted tracking-widest mt-2">{stat.label}</p>
                      </div>
                    ))}
                  </div>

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
                        animate={{ width: '84%' }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary via-secondary to-fuchsia-500 shadow-[0_0_20px_rgba(0,242,255,0.3)]"
                      ></motion.div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                      {[
                        { icon: UserPlus, label: 'Peak Inflow', value: '18', unit: 'guests/min', color: 'text-primary' },
                        { icon: Clock, label: 'Avg Dwell', value: '142', unit: 'mins', color: 'text-text-main' },
                        { icon: Grid, label: 'Active Zones', value: '4/6', unit: 'Zones', color: 'text-text-main' },
                        { icon: Zap, label: 'Energy Level', value: '92%', unit: 'High', color: 'text-secondary' },
                      ].map((item, i) => (
                        <div key={i} className="space-y-2">
                          <div className="flex items-center gap-2 text-text-muted">
                            <item.icon className={cn("w-4 h-4", item.color)} />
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

                <div className="col-span-12 lg:col-span-4 space-y-8">
                  <div className="px-4">
                    <h3 className="text-2xl font-black text-text-main tracking-tight">Risk & Anomalies</h3>
                    <p className="text-[0.6875rem] uppercase text-text-muted font-black tracking-widest mt-1">Behavioral intelligence</p>
                  </div>
                  
                  <div className="glass rounded-[2.5rem] p-8 border border-surface-accent space-y-6">
                    {[
                      { icon: UserMinus, label: 'No-show Rate', value: '4.2%', change: '+0.8%', color: 'text-red-500', sub: 'Past 7 days avg' },
                      { icon: XCircle, label: 'Cancellations', value: '12', change: '-2.1%', color: 'text-primary', sub: 'Within 24hrs notice' },
                      { icon: Timer, label: 'Prime Stay', value: '118m', change: 'Stable', color: 'text-text-muted', sub: 'Evening prime time' },
                      { icon: DollarSign, label: 'Avg Bottle', value: '€320', change: '+5.4%', color: 'text-primary', sub: 'Table service avg' },
                      { icon: Gauge, label: 'Entry Velocity', value: '18p/m', change: 'Stable', color: 'text-text-muted', sub: 'Main entrance flow' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-surface-soft border border-surface-accent hover:bg-surface-accent transition-all group">
                        <div className="flex items-center gap-4">
                          <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center border border-surface-accent group-hover:scale-110 transition-transform", item.color === 'text-red-500' ? 'bg-red-500/10' : 'bg-surface-soft')}>
                            <item.icon className={cn("w-6 h-6", item.color)} />
                          </div>
                          <div>
                            <p className="text-sm font-black text-text-main uppercase tracking-tight">{item.label}</p>
                            <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">{item.sub}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={cn("text-xl font-black", item.color === 'text-red-500' ? 'text-red-500' : 'text-text-main')}>{item.value}</p>
                          <span className={cn("text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-widest", 
                            item.change.startsWith('+') ? 'text-red-500 bg-red-500/10' : 
                            item.change.startsWith('-') ? 'text-primary bg-primary/10' : 'text-text-muted bg-surface-soft'
                          )}>{item.change}</span>
                        </div>
                      </div>
                    ))}
                    
                    <div className="pt-6 mt-6 border-t border-surface-accent">
                      <div className="flex items-end gap-1.5 h-20 mb-4">
                        {[1, 2, 3, 4, 3.5, 3, 2, 1.5, 2.5, 4, 5, 3].map((h, idx) => (
                          <div key={idx} className={cn("flex-1 rounded-t-lg transition-all", idx === 10 ? "bg-secondary shadow-[0_0_10px_rgba(112,0,255,0.5)]" : "bg-surface-accent")} style={{ height: `${h * 20}%` }}></div>
                        ))}
                      </div>
                      <p className="text-center text-[0.6rem] text-text-muted font-black uppercase tracking-widest">Live Occupancy Flux (Last 60 mins)</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Weekly Revenue Delta - Enhanced */}
              <div className="glass rounded-[3rem] p-10 border border-surface-accent grid grid-cols-1 lg:grid-cols-3 gap-12 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-primary/5 to-transparent pointer-events-none"></div>
                <div className="space-y-6 relative z-10">
                  <p className="text-[0.6875rem] font-black uppercase tracking-widest text-text-muted">Weekly Revenue Delta</p>
                  <div className="flex items-baseline gap-2">
                    <h4 className="text-6xl font-black text-text-main tracking-tighter">$148.2k</h4>
                    <span className="text-xl font-bold text-primary">USD</span>
                  </div>
                  <div className="flex items-center gap-3 text-primary font-black bg-primary/10 w-fit px-4 py-2 rounded-xl border border-primary/20">
                    <TrendingUp className="w-5 h-5" />
                    <span className="text-sm uppercase tracking-widest">+24.3% vs last week</span>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed font-medium">
                    Revenue surge driven by high-conversion VIP bookings and optimized dynamic pricing strategy.
                  </p>
                </div>
                <div className="lg:col-span-2 relative h-48 flex items-end gap-4 relative z-10">
                  {[12, 18, 16.5, 22, 29, 32, 19.5].map((val, i) => (
                    <div key={i} className="flex-1 group/bar relative">
                      <motion.div 
                        initial={{ height: 0 }}
                        animate={{ height: `${(val / 32) * 100}%` }}
                        transition={{ delay: i * 0.1, duration: 1 }}
                        className={cn("w-full rounded-2xl transition-all duration-500 relative", 
                          i === 5 ? "bg-gradient-to-t from-secondary to-fuchsia-500 shadow-2xl shadow-secondary/40" : "bg-surface-accent hover:bg-surface-accent/80"
                        )} 
                      >
                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-surface-soft text-text-main text-[10px] font-black px-3 py-1.5 rounded-lg whitespace-nowrap transition-all border border-surface-accent shadow-2xl">
                          ${val}k
                        </div>
                      </motion.div>
                      <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[0.6rem] font-black text-text-muted uppercase tracking-widest">
                        {['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}
                      </span>
                    </div>
                  ))}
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
