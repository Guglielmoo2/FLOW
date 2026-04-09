import React, { useState, useEffect } from 'react';
import {
  Users,
  UserCheck,
  TrendingUp,
  DollarSign,
  Clock,
  Star,
  MessageSquare,
  MoreHorizontal,
  Search,
  Filter,
  ArrowUpRight,
  Shield,
  GlassWater,
  User,
  Music,
  Briefcase,
  Mail,
  Phone,
  Calendar,
  Wallet,
  Receipt,
  ArrowDownRight,
  Pencil,
  Check,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useVenue } from '../context/VenueContext';
import { TopBar } from '../components/TopBar';
import { StaffMember } from '../types';
import { staffService } from '../shared/data/staff';
import { bookingService } from '../shared/data/bookings';
import type { StaffMember as DbStaff } from '../shared/domain/types';

function toUiStaff(s: DbStaff, venueName: string): StaffMember {
  const isPR = s.roleTitle?.toLowerCase().includes('pr') ?? false;
  const statusMap: Record<string, StaffMember['status']> = {
    active: 'on-duty',
    inactive: 'off-duty',
  };
  // TIME columns come back as 'HH:MM:SS' — trim to 'HH:MM'
  const trimTime = (t: string | null) => t ? t.slice(0, 5) : '';
  return {
    id: s.id,
    name: s.name,
    role: isPR ? 'PR' : 'Manager',
    status: statusMap[s.status] ?? 'off-duty',
    performance: s.performance ?? 0,
    shiftStart: trimTime(s.shiftStart),
    shiftEnd: trimTime(s.shiftEnd),
    avatar: s.imageUrl ?? '',
    venue: venueName,
    commissionRate: isPR ? 0.20 : undefined,
  };
}

const RoleIcon = ({ role }: { role: StaffMember['role'] }) => {
  switch (role) {
    case 'Manager': return <Briefcase className="w-4 h-4" />;
    case 'PR': return <Users className="w-4 h-4" />;
    default: return <Users className="w-4 h-4" />;
  }
};

export const Staffing: React.FC = () => {
  const { selectedVenue } = useVenue();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);
  const [shiftStartInput, setShiftStartInput] = useState('');
  const [shiftEndInput, setShiftEndInput] = useState('');
  const [savingShift, setSavingShift] = useState(false);

  useEffect(() => {
    if (!selectedVenue?.id) return;
    const venueId = selectedVenue.id;
    Promise.all([
      staffService.listByVenue({ venueId }),
      bookingService.statsByStaff(venueId),
    ])
      .then(([staffData, stats]) => {
        setStaff(staffData.map((s) => {
          const ui = toUiStaff(s, selectedVenue.name);
          const st = stats[s.id];
          if (st) {
            ui.totalRevenueGenerated = st.revenue;
            ui.tablesManaged = st.tablesManaged;
          }
          return ui;
        }));
      })
      .catch(console.error);
  }, [selectedVenue?.id]);

  const applyStaffPatch = (id: string, patch: Partial<StaffMember>) => {
    setStaff((prev) => prev.map((s) => s.id === id ? { ...s, ...patch } : s));
  };

  const handleSaveShift = async (memberId: string) => {
    const prev = staff.find((s) => s.id === memberId);
    applyStaffPatch(memberId, { shiftStart: shiftStartInput, shiftEnd: shiftEndInput });
    setEditingShiftId(null);
    setSavingShift(true);
    try {
      // TIME column format is 'HH:MM:SS', browser time input gives 'HH:MM'
      await staffService.update(memberId, {
        shiftStart: shiftStartInput ? `${shiftStartInput}:00` : null,
        shiftEnd: shiftEndInput ? `${shiftEndInput}:00` : null,
      });
    } catch (err) {
      console.error('[Staffing] shift save failed', err);
      if (prev) applyStaffPatch(memberId, { shiftStart: prev.shiftStart, shiftEnd: prev.shiftEnd });
    } finally {
      setSavingShift(false);
    }
  };

  const filteredStaff = staff.filter(s =>
    (roleFilter === 'All' || s.role === roleFilter) &&
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPRRevenue = filteredStaff
    .filter(s => s.role === 'PR')
    .reduce((acc, curr) => acc + (curr.totalRevenueGenerated || 0), 0);

  const totalPRCommissions = totalPRRevenue * 0.20;
  const totalFlowCommissions = totalPRRevenue * 0.10;
  const totalCosts = totalPRCommissions + totalFlowCommissions;

  const stats = [
    { label: 'Active PRs', value: filteredStaff.filter(s => s.role === 'PR').length, icon: Users, color: 'text-primary' },
    { label: 'PR Revenue', value: `€${totalPRRevenue.toLocaleString()}`, icon: TrendingUp, color: 'text-green-400' },
    { label: 'Total Commissions', value: `€${totalCosts.toLocaleString()}`, icon: Wallet, color: 'text-red-400' },
    { label: 'FLOW Fee (10%)', value: `€${totalFlowCommissions.toLocaleString()}`, icon: Receipt, color: 'text-secondary' },
  ];

  return (
    <div className="flex-1 min-h-screen bg-surface">
      <TopBar 
        title={`${selectedVenue?.name || 'Venue'} PR Management`} 
        subtitle="Track PR performance, generated revenue, and commission costs" 
      />
      
      <main className="p-8 max-w-7xl mx-auto space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass p-6 rounded-2xl border border-surface-accent relative group overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-12 -mt-12 blur-2xl group-hover:bg-primary/10 transition-all"></div>
              <div className="flex items-center justify-between mb-4">
                <div className={cn("w-10 h-10 rounded-xl bg-surface-soft flex items-center justify-center border border-surface-accent", stat.color)}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">{stat.label}</p>
              <h3 className="text-2xl font-black text-text-main mt-1">{stat.value}</h3>
            </motion.div>
          ))}
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input 
              type="text" 
              placeholder="Search PR members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 pl-12 pr-4 text-sm text-text-main focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>
          
          <div className="flex items-center gap-2">
            {['All', 'PR', 'Manager'].map((role) => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                className={cn(
                  "px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all border",
                  roleFilter === role 
                    ? "bg-primary text-white border-primary shadow-lg shadow-primary/20" 
                    : "bg-surface-soft text-text-muted border-surface-accent hover:bg-surface-accent"
                )}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* PR List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredStaff.map((member, index) => (
              <motion.div
                key={member.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: index * 0.05 }}
                className="glass p-6 rounded-2xl border border-surface-accent group hover:border-primary/30 transition-all duration-500"
              >
                <div className="flex items-start gap-4">
                  <div className="relative">
                    <img 
                      src={member.avatar} 
                      alt={member.name} 
                      className="w-20 h-20 rounded-2xl object-cover border-2 border-surface-accent"
                      referrerPolicy="no-referrer"
                    />
                    <div className={cn(
                      "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-surface flex items-center justify-center",
                      member.status === 'on-duty' ? "bg-green-400" : 
                      member.status === 'on-break' ? "bg-orange-400" : "bg-text-muted"
                    )}>
                      <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="text-xl font-black text-text-main truncate tracking-tight">{member.name}</h3>
                      <div className="flex items-center gap-2">
                        <button className="p-2 rounded-lg hover:bg-surface-soft text-text-muted transition-colors">
                          <MessageSquare className="w-4 h-4" />
                        </button>
                        <button className="p-2 rounded-lg hover:bg-surface-soft text-text-muted transition-colors">
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 text-[10px] text-text-muted mb-6">
                      <div className="flex items-center gap-1.5">
                        <RoleIcon role={member.role} />
                        <span className="font-bold uppercase tracking-widest text-primary">{member.role}</span>
                      </div>
                      <div className="w-1 h-1 rounded-full bg-surface-accent"></div>
                      {editingShiftId === member.id ? (
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          <input
                            type="time"
                            value={shiftStartInput}
                            onChange={(e) => setShiftStartInput(e.target.value)}
                            className="bg-surface-soft border border-surface-accent rounded px-1 py-0.5 text-[10px] text-text-main focus:outline-none focus:border-primary/50 w-20"
                          />
                          <span>–</span>
                          <input
                            type="time"
                            value={shiftEndInput}
                            onChange={(e) => setShiftEndInput(e.target.value)}
                            className="bg-surface-soft border border-surface-accent rounded px-1 py-0.5 text-[10px] text-text-main focus:outline-none focus:border-primary/50 w-20"
                          />
                          <button
                            onClick={() => handleSaveShift(member.id)}
                            disabled={savingShift}
                            className="p-0.5 rounded text-primary hover:bg-primary/10 transition-colors disabled:opacity-40"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setEditingShiftId(null)}
                            className="p-0.5 rounded text-text-muted hover:bg-surface-soft transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setShiftStartInput(member.shiftStart ?? '');
                            setShiftEndInput(member.shiftEnd ?? '');
                            setEditingShiftId(member.id);
                          }}
                          className="flex items-center gap-1.5 group"
                        >
                          <Clock className="w-3 h-3" />
                          <span className="font-bold uppercase tracking-widest">
                            {member.shiftStart && member.shiftEnd
                              ? `${member.shiftStart} - ${member.shiftEnd}`
                              : 'Set shift'}
                          </span>
                          <Pencil className="w-2.5 h-2.5 text-text-muted/40 group-hover:text-primary transition-colors" />
                        </button>
                      )}
                    </div>

                    {member.role === 'PR' && (
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-surface-soft border border-surface-accent">
                          <p className="text-[8px] font-bold text-text-muted uppercase tracking-widest mb-1">Revenue</p>
                          <p className="text-sm font-black text-green-400">€{(member.totalRevenueGenerated || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-surface-soft border border-surface-accent">
                          <p className="text-[8px] font-bold text-text-muted uppercase tracking-widest mb-1">Cost (20%)</p>
                          <p className="text-sm font-black text-red-400">€{((member.totalRevenueGenerated || 0) * 0.20).toLocaleString()}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-surface-soft border border-surface-accent">
                          <p className="text-[8px] font-bold text-text-muted uppercase tracking-widest mb-1">Tables</p>
                          <p className="text-sm font-black text-text-main">{member.tablesManaged || 0}</p>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex-1 mr-4">
                        <div className="flex justify-between text-[8px] font-bold uppercase tracking-widest text-text-muted mb-1">
                          <span>Target Progress</span>
                          <span>{member.performance}%</span>
                        </div>
                        <div className="w-full h-1 bg-surface-accent rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-primary to-secondary rounded-full" 
                            style={{ width: `${member.performance}%` }}
                          ></div>
                        </div>
                      </div>
                      <button className="px-4 py-2 rounded-xl bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-widest hover:bg-primary/20 transition-all border border-primary/20">
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* PR Performance Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 glass p-8 rounded-[2rem] border border-surface-accent">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-xl font-black text-text-main tracking-tight">PR Revenue Distribution</h3>
                <p className="text-sm text-text-muted">Contribution to total venue revenue</p>
              </div>
              <div className="flex items-center gap-2 text-primary font-bold">
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs uppercase tracking-widest">+15.4% this week</span>
              </div>
            </div>
            
            <div className="h-64 w-full flex items-end gap-4">
              {filteredStaff.filter(s => s.role === 'PR').map((pr, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-3 group">
                  <div className="w-full relative">
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: `${((pr.totalRevenueGenerated || 0) / 25000) * 100}%` }}
                      className="w-full bg-primary/20 group-hover:bg-primary/40 rounded-t-xl transition-all relative"
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all bg-surface-dark text-text-main text-[10px] px-2 py-1 rounded whitespace-nowrap border border-surface-accent">
                        €{pr.totalRevenueGenerated?.toLocaleString()}
                      </div>
                    </motion.div>
                  </div>
                  <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest truncate w-full text-center">{pr.name.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass p-8 rounded-[2rem] border border-surface-accent flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-black text-text-main tracking-tight mb-2">Commission Summary</h3>
              <p className="text-xs text-text-muted leading-relaxed">
                Total costs include <span className="text-primary font-bold">20% PR commission</span> and <span className="text-secondary font-bold">10% FLOW platform fee</span> per table.
              </p>
            </div>

            <div className="space-y-6 my-8">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Total Costs</p>
                  <p className="text-3xl font-black text-red-400">€{totalCosts.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Net Revenue</p>
                  <p className="text-xl font-black text-green-400">€{(totalPRRevenue - totalCosts).toLocaleString()}</p>
                </div>
              </div>
              
              <div className="w-full h-3 bg-surface-accent rounded-full overflow-hidden flex">
                <div className="h-full bg-green-400 w-[70%]"></div>
                <div className="h-full bg-red-400 w-[20%]"></div>
                <div className="h-full bg-secondary w-[10%]"></div>
              </div>
              
              <div className="grid grid-cols-3 gap-2 text-[8px] font-bold uppercase tracking-widest">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-green-400"></div>
                  <span className="text-green-400 text-[7px]">70% Net</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-red-400"></div>
                  <span className="text-red-400 text-[7px]">20% PR</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-secondary"></div>
                  <span className="text-secondary text-[7px]">10% FLOW</span>
                </div>
              </div>
            </div>

            <button className="w-full py-4 rounded-2xl bg-primary text-white text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all shadow-lg shadow-primary/20">
              Generate Payout Report
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
