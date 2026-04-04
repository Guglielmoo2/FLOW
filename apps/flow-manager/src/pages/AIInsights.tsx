import React from 'react';
import { 
  Sparkles, 
  TrendingUp, 
  Bell, 
  DollarSign, 
  Users, 
  CalendarCheck, 
  Euro, 
  PieChart, 
  ArrowUp, 
  ArrowDown,
  ArrowLeft,
  ChevronRight,
  Zap,
  Clock,
  AlertTriangle,
  Heart,
  Award,
  User,
  Settings
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { useVenue } from '../context/VenueContext';
import { useNavigate } from 'react-router-dom';

export const AIInsights: React.FC = () => {
  const { selectedVenue } = useVenue();
  const navigate = useNavigate();

  return (
    <div className="flex-1 min-h-screen bg-surface">
      <header className="flex justify-between items-center w-full px-10 py-6 bg-surface-bright/50 backdrop-blur-md sticky top-0 z-30 border-b border-surface-accent">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => navigate('/analytics')}
            className="p-2 rounded-xl bg-surface-soft hover:bg-surface-accent text-text-muted hover:text-text-main transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col">
            <h1 className="text-xl font-bold text-text-main tracking-tight">AI Insights</h1>
            <p className="text-[0.6875rem] uppercase text-text-muted tracking-widest font-semibold mt-1">
              {selectedVenue?.name} • Intelligent Performance Overview
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="bg-surface-soft px-4 py-2 rounded-full flex items-center gap-2 border border-surface-accent">
            <CalendarCheck className="w-4 h-4 text-primary" />
            <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-text-muted">Last 30 Days</span>
          </div>
          <div className="h-10 w-10 rounded-full bg-surface-soft overflow-hidden border-2 border-primary shadow-sm">
            <img 
              alt="User Profile" 
              className="h-full w-full object-cover" 
              src="https://picsum.photos/seed/manager/100/100"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </header>

      <main className="p-10 max-w-[1400px] mx-auto space-y-10">
        {/* AI Insights Card */}
        <section>
          <div className="relative overflow-hidden rounded-[1.5rem] p-px bg-gradient-to-br from-primary via-secondary to-primary shadow-2xl">
            <div className="bg-surface/95 backdrop-blur-xl rounded-[1.45rem] p-8 relative flex flex-col md:flex-row gap-8 items-center">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-6">
                  <Sparkles className="w-6 h-6 text-secondary" />
                  <h2 className="text-xl font-bold text-text-main">AI Insights</h2>
                </div>
                <div className="space-y-4">
                  {[
                    { 
                      icon: TrendingUp, 
                      color: 'text-primary', 
                      bg: 'bg-primary/10', 
                      text: 'Saturday events generate +32% more revenue than average.',
                      suggestion: 'Increase VIP price by 10-15%'
                    },
                    { 
                      icon: Bell, 
                      color: 'text-secondary', 
                      bg: 'bg-secondary/10', 
                      text: 'No-show rate increased by 12% this week.',
                      suggestion: 'Send reminder notifications'
                    }
                  ].map((insight, i) => (
                    <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-surface-soft transition-all hover:bg-surface-accent border border-surface-accent">
                      <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", insight.bg)}>
                        <insight.icon className={cn("w-5 h-5", insight.color)} />
                      </div>
                      <div>
                        <p className="text-text-main font-semibold text-[0.875rem]">{insight.text}</p>
                        <p className="text-text-muted text-[0.875rem] mt-1">
                          <span className={cn("font-bold", insight.color)}>Suggestion:</span> {insight.suggestion}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="w-full md:w-1/3">
                <div className="glass rounded-2xl p-6 border border-surface-accent flex flex-col items-center text-center">
                  <div className="text-[0.6875rem] font-black uppercase text-text-muted mb-2">Efficiency Score</div>
                  <div className="text-5xl font-black text-primary tracking-tighter mb-4">88<span className="text-xl">%</span></div>
                  <div className="w-full bg-surface-soft h-2 rounded-full mb-4">
                    <div className="bg-gradient-to-r from-primary to-secondary h-full rounded-full w-[88%]"></div>
                  </div>
                  <p className="text-[0.6875rem] text-text-muted uppercase font-bold tracking-widest">Top 5% of Venues</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Revenue', value: '€142,500', change: '14.2%', trend: 'up', icon: DollarSign, color: 'text-primary' },
            { label: 'Profit', value: '€48,210', change: '8.4%', trend: 'up', icon: TrendingUp, color: 'text-secondary' },
            { label: 'Occupancy', value: '94%', change: '2.1%', trend: 'down', icon: Users, color: 'text-primary' },
            { label: 'Bookings', value: '1,204', change: '21%', trend: 'up', icon: CalendarCheck, color: 'text-secondary' },
          ].map((kpi, i) => (
            <div key={i} className="glass p-6 rounded-[1.5rem] transition-all hover:translate-y-[-4px] border border-surface-accent">
              <div className="flex justify-between items-start mb-4">
                <kpi.icon className={cn("w-5 h-5", kpi.color)} />
                <span className={cn("px-3 py-1 rounded-full text-[0.6rem] font-black uppercase tracking-widest italic bg-surface-soft", kpi.color)}>In evidenza</span>
              </div>
              <div className="text-[0.6875rem] font-bold text-text-muted uppercase tracking-wider">{kpi.label}</div>
              <div className="text-3xl font-black text-text-main tracking-tighter my-1">{kpi.value}</div>
              <div className={cn("flex items-center gap-1 text-[0.75rem] font-bold", kpi.trend === 'up' ? 'text-primary' : 'text-secondary')}>
                {kpi.trend === 'up' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                {kpi.change} vs last month
              </div>
              <div className="mt-6 h-12 flex items-end gap-1">
                {[2, 5, 4, 8, 10, 6].map((h, idx) => (
                  <div key={idx} className={cn("w-full rounded-sm", kpi.color === 'text-primary' ? 'bg-primary/20' : 'bg-secondary/20')} style={{ height: `${h * 10}%` }}></div>
                ))}
              </div>
              <button className="mt-6 w-full text-[0.6875rem] uppercase font-bold tracking-widest text-primary hover:bg-primary/10 py-2 rounded-lg transition-colors">Metti in evidenza</button>
            </div>
          ))}
        </section>

        {/* Detailed Analytics Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Financial Performance */}
          <div className="glass p-8 rounded-[1.5rem] border border-surface-accent">
            <h3 className="text-lg font-bold text-text-main mb-8">Financial Performance</h3>
            <div className="space-y-6">
              {[
                { label: 'Gross Revenue', value: '€182,400.00', change: '+18%', status: 'vs Target', icon: DollarSign, color: 'text-primary', bg: 'bg-primary/10' },
                { label: 'Total Expenses', value: '€94,120.00', change: '+4%', status: 'vs Target', icon: TrendingUp, color: 'text-red-500', bg: 'bg-red-500/10' },
                { label: 'Net Margin', value: '48.3%', change: '+2.4%', status: 'vs Target', icon: PieChart, color: 'text-secondary', bg: 'bg-secondary/10' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-surface-soft border border-surface-accent">
                  <div className="flex items-center gap-4">
                    <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", item.bg)}>
                      <item.icon className={cn("w-6 h-6", item.color)} />
                    </div>
                    <div>
                      <div className="text-[0.6875rem] font-bold uppercase tracking-widest text-text-muted">{item.label}</div>
                      <div className="text-xl font-black text-text-main">{item.value}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={cn("font-bold text-sm", item.color === 'text-red-500' ? 'text-red-500' : 'text-primary')}>{item.change}</div>
                    <div className="text-[0.6875rem] text-text-muted/60">{item.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Customer Insights */}
          <div className="glass p-8 rounded-[1.5rem] border border-surface-accent flex flex-col">
            <h3 className="text-lg font-bold text-text-main mb-8">Customer Insights</h3>
            <div className="flex-1 space-y-8">
              <div>
                <div className="flex justify-between text-[0.6875rem] font-bold uppercase tracking-widest text-text-muted mb-2">
                  <span>New vs Returning</span>
                  <span className="text-primary">64% Returning</span>
                </div>
                <div className="h-3 w-full bg-surface-soft rounded-full flex overflow-hidden">
                  <div className="h-full bg-primary w-[64%]"></div>
                  <div className="h-full bg-secondary w-[36%]"></div>
                </div>
                <div className="flex justify-between mt-2 text-[0.6875rem] text-text-muted/60">
                  <span>36% New Customers</span>
                  <span>Loyalty Growth +4%</span>
                </div>
              </div>
              <div className="pt-6 border-t border-surface-accent">
                <div className="text-[0.6875rem] font-bold uppercase tracking-widest text-text-muted mb-4">Avg Spend Per Head</div>
                <div className="flex items-end gap-2">
                  <div className="text-4xl font-black text-text-main tracking-tighter">€64.50</div>
                  <div className="text-primary font-bold text-sm pb-1 mb-1">+€12.20 increase</div>
                </div>
                <p className="text-[0.875rem] text-text-muted mt-2 leading-relaxed italic">
                  Driven by high-tier wine sales during the 'Sunset Jazz' event series.
                </p>
              </div>
              <button className="mt-auto w-full py-4 rounded-xl bg-surface-soft text-[0.6875rem] uppercase font-bold tracking-widest text-text-main hover:bg-surface-accent transition-colors border border-surface-accent">
                View Detailed Report
              </button>
            </div>
          </div>
        </div>

        {/* Table Performance (Full Width) */}
        <section className="glass p-8 rounded-[1.5rem] border border-surface-accent">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h3 className="text-lg font-bold text-text-main">Table Performance</h3>
              <p className="text-[0.875rem] text-text-muted">Efficiency metrics by zone and table layout.</p>
            </div>
            <div className="flex gap-2">
              <button className="px-4 py-2 rounded-lg bg-surface-soft text-[0.6875rem] font-bold uppercase tracking-wider text-text-muted hover:text-text-main transition-all">All Zones</button>
              <button className="px-4 py-2 rounded-lg bg-primary text-white text-[0.6875rem] font-bold uppercase tracking-wider">VIP Lounge</button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { label: 'Fill Rate', value: '92.4%', color: 'text-primary', progress: 92, sub: 'Peak time occupancy reached 100% on 4 occasions this month.' },
              { label: 'Avg Guests', value: '4.2', color: 'text-secondary', icon: Users, sub: 'Largest group size recorded was 24 in the Private Gallery.' },
              { label: 'Turnover Rate', value: '2.1x', color: 'text-text-main', badge: 'Highly Efficient', sub: 'Average dining time: 1h 45m. Optimized via digital menu flow.' },
            ].map((metric, i) => (
              <div key={i} className="p-6 border border-surface-accent rounded-2xl bg-surface-soft">
                <div className="text-[0.6875rem] font-bold uppercase tracking-widest text-text-muted mb-1">{metric.label}</div>
                <div className={cn("text-3xl font-black mb-2", metric.color)}>{metric.value}</div>
                
                {metric.progress && (
                  <div className="h-1.5 w-full bg-surface-accent rounded-full overflow-hidden">
                    <div className="h-full bg-primary w-[92%]"></div>
                  </div>
                )}

                {metric.icon && (
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map(idx => (
                      <metric.icon key={idx} className="w-4 h-4 text-secondary" />
                    ))}
                    <metric.icon className="w-4 h-4 text-text-muted/30" />
                  </div>
                )}

                {metric.badge && (
                  <div className="text-[0.75rem] font-bold text-primary flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    {metric.badge}
                  </div>
                )}

                <p className="mt-4 text-[0.75rem] text-text-muted leading-relaxed">{metric.sub}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
