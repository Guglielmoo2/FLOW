import React, { useState, useEffect } from 'react';
import {
  Users,
  Maximize2,
  Minimize2,
  Filter,
  LayoutGrid,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ChevronRight,
  X,
  TrendingUp,
  Pencil,
  LogIn,
  LogOut
} from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { Table } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useVenue } from '../context/VenueContext';
import { tableService } from '../shared/data/tables';
import { auditService } from '../shared/data/audit';
import { format } from 'date-fns';
import type { EventTable as DbTable, AuditLog } from '../shared/domain/types';

function toUiTable(t: DbTable): Table {
  return {
    id: t.id,
    number: t.tableNumber,
    capacity: t.capacity,
    status: t.status,
    x: t.posX ?? 100,
    y: t.posY ?? 100,
    type: t.tableType,
    reservedBottles: t.reservedBottles ?? [],
    guestName: t.guestName,
    seatedAt: t.seatedAt,
  };
}

function formatSeatedAt(seatedAt: string | null | undefined): string {
  if (!seatedAt) return '—';
  const seated = new Date(seatedAt);
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - seated.getTime());
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const timeStr = format(seated, 'HH:mm');
  if (hours > 0) return `${timeStr} (${hours}h ${mins}m)`;
  return `${timeStr} (${mins}m)`;
}

export const Operations: React.FC = () => {
  const { selectedVenue } = useVenue();
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [zoom, setZoom] = useState(1);
  const [sidebarWidth, setSidebarWidth] = useState(384);
  const [isResizing, setIsResizing] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [bottleInput, setBottleInput] = useState('');
  const [savingBottles, setSavingBottles] = useState(false);
  const [editingGuestName, setEditingGuestName] = useState(false);
  const [guestNameInput, setGuestNameInput] = useState('');
  const [savingCheckin, setSavingCheckin] = useState(false);

  // Generic patch for any table fields in both lists + selectedTable
  const applyTablePatch = (tableId: string, patch: Partial<Table>) => {
    setTables((prev) =>
      prev.map((t) => t.id === tableId ? { ...t, ...patch } : t)
    );
    setSelectedTable((prev) =>
      prev?.id === tableId ? { ...prev, ...patch } : prev
    );
  };

  const handleSaveGuestName = async () => {
    if (!selectedTable) return;
    const name = guestNameInput.trim() || null;
    const prev = selectedTable.guestName;
    applyTablePatch(selectedTable.id, { guestName: name });
    setEditingGuestName(false);
    setSavingCheckin(true);
    try {
      await tableService.update(selectedTable.id, { guestName: name });
    } catch (err) {
      console.error('[Operations] guest name save failed', err);
      applyTablePatch(selectedTable.id, { guestName: prev });
    } finally {
      setSavingCheckin(false);
    }
  };

  const handleCheckIn = async () => {
    if (!selectedTable) return;
    const now = new Date().toISOString();
    const prev = selectedTable.seatedAt;
    applyTablePatch(selectedTable.id, { seatedAt: now, status: 'occupied' });
    setSavingCheckin(true);
    try {
      await tableService.update(selectedTable.id, { seatedAt: now, status: 'occupied' });
    } catch (err) {
      console.error('[Operations] check-in failed', err);
      applyTablePatch(selectedTable.id, { seatedAt: prev, status: selectedTable.status });
    } finally {
      setSavingCheckin(false);
    }
  };

  const handleCheckOut = async () => {
    if (!selectedTable) return;
    const prevSeated = selectedTable.seatedAt;
    const prevGuest = selectedTable.guestName;
    applyTablePatch(selectedTable.id, { seatedAt: null, guestName: null, status: 'cleaning' });
    setSavingCheckin(true);
    try {
      await tableService.update(selectedTable.id, { seatedAt: null, guestName: null, status: 'cleaning' });
    } catch (err) {
      console.error('[Operations] check-out failed', err);
      applyTablePatch(selectedTable.id, { seatedAt: prevSeated, guestName: prevGuest, status: selectedTable.status });
    } finally {
      setSavingCheckin(false);
    }
  };

  // Update both the flat tables list and the selectedTable reference
  const applyBottleUpdate = (tableId: string, bottles: string[]) => {
    setTables((prev) =>
      prev.map((t) => t.id === tableId ? { ...t, reservedBottles: bottles } : t)
    );
    setSelectedTable((prev) =>
      prev?.id === tableId ? { ...prev, reservedBottles: bottles } : prev
    );
  };

  const handleAddBottle = async () => {
    const name = bottleInput.trim();
    if (!name || !selectedTable) return;
    const next = [...(selectedTable.reservedBottles ?? []), name];
    applyBottleUpdate(selectedTable.id, next);
    setBottleInput('');
    setSavingBottles(true);
    try {
      await tableService.update(selectedTable.id, { reservedBottles: next });
    } catch (err) {
      console.error('[Operations] bottle add failed', err);
      // revert
      applyBottleUpdate(selectedTable.id, selectedTable.reservedBottles ?? []);
    } finally {
      setSavingBottles(false);
    }
  };

  const handleRemoveBottle = async (idx: number) => {
    if (!selectedTable) return;
    const prev = selectedTable.reservedBottles ?? [];
    const next = prev.filter((_, i) => i !== idx);
    applyBottleUpdate(selectedTable.id, next);
    setSavingBottles(true);
    try {
      await tableService.update(selectedTable.id, { reservedBottles: next });
    } catch (err) {
      console.error('[Operations] bottle remove failed', err);
      applyBottleUpdate(selectedTable.id, prev);
    } finally {
      setSavingBottles(false);
    }
  };

  useEffect(() => {
    if (!selectedVenue?.id) return;
    tableService
      .listByVenue({ venueId: selectedVenue.id })
      .then((data) => setTables(data.map(toUiTable)))
      .catch(console.error);
    auditService
      .listByVenue(selectedVenue.id, { limit: 8 })
      .then(setAuditLogs)
      .catch(console.error);
  }, [selectedVenue?.id]);

  const total = tables.length || 1;
  const occupied = tables.filter(t => t.status === 'occupied').length;
  const available = tables.filter(t => t.status === 'available').length;
  const reservedOrCleaning = tables.filter(t => t.status === 'reserved' || t.status === 'cleaning').length;
  const totalGuests = tables.filter(t => t.status === 'occupied').reduce((sum, t) => sum + t.capacity, 0);

  const occupancyData = [
    { name: 'Occupied', value: Math.round((occupied / total) * 100), color: '#00D1FF' },
    { name: 'Available', value: Math.round((available / total) * 100), color: '#ffffff10' },
    { name: 'Reserved', value: Math.round((reservedOrCleaning / total) * 100), color: '#FF00FF' },
  ];

  const startResizing = React.useCallback((e: React.MouseEvent) => {
    setIsResizing(true);
    e.preventDefault();
  }, []);

  const stopResizing = React.useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = React.useCallback((e: MouseEvent) => {
    if (isResizing) {
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth > 300 && newWidth < 600) {
        setSidebarWidth(newWidth);
      }
    }
  }, [isResizing]);

  React.useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  return (
    <div className="flex-1 min-h-screen bg-surface flex flex-col">
      <TopBar 
        title={`${selectedVenue?.name || 'Venue'} Operations`} 
        subtitle={`Real-time floor plan and table management for ${selectedVenue?.name || 'your venue'}`} 
      />
      
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: Floor Plan */}
        <main className="flex-1 relative overflow-hidden bg-surface-soft p-8">
          <div className="absolute top-8 left-8 z-10 flex items-center gap-2">
            <button 
              onClick={() => setZoom(prev => Math.min(prev + 0.1, 2))}
              className="p-2 rounded-lg glass hover:bg-surface-accent text-text-main transition-all"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setZoom(prev => Math.max(prev - 0.1, 0.5))}
              className="p-2 rounded-lg glass hover:bg-surface-accent text-text-main transition-all"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
            <div className="h-8 w-[1px] bg-surface-accent mx-2"></div>
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg glass hover:bg-surface-accent text-text-main text-sm font-medium transition-all">
              <Filter className="w-4 h-4" />
              Filter
            </button>
          </div>

          <div className="absolute top-8 right-8 z-10 flex items-center gap-4">
            <div className="flex items-center gap-4 px-4 py-2 rounded-xl glass">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Occupied</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-surface-accent"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-secondary"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Reserved</span>
              </div>
            </div>
          </div>

          {/* Floor Plan Canvas */}
          <div className="w-full h-full flex items-center justify-center">
            <div 
              className="relative transition-transform duration-300 ease-out"
              style={{ 
                transform: `scale(${zoom})`, 
                transformOrigin: 'center center',
                width: '800px', // Fixed virtual canvas size for centering
                height: '600px'
              }}
            >
              {/* Grid Background */}
              <div className="absolute inset-0 opacity-10 pointer-events-none" 
                   style={{ backgroundImage: 'radial-gradient(circle, var(--text-main) 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
              </div>

              {tables.map((table) => (
                <motion.div
                  key={table.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.05 }}
                  onClick={() => setSelectedTable(table)}
                  className={cn(
                    "absolute cursor-pointer rounded-xl flex flex-col items-center justify-center transition-all duration-300",
                    table.type === 'vip' ? "w-24 h-24" : table.type === 'booth' ? "w-20 h-28" : "w-16 h-16",
                    selectedTable?.id === table.id ? "ring-2 ring-primary ring-offset-4 ring-offset-surface scale-110 z-20" : "",
                    table.status === 'occupied' ? "bg-primary/20 border border-primary/40" :
                    table.status === 'reserved' ? "bg-secondary/20 border border-secondary/40" :
                    table.status === 'cleaning' ? "bg-yellow-400/20 border border-yellow-400/40" :
                    "bg-surface-soft border border-surface-accent hover:bg-surface-accent"
                  )}
                  style={{ left: table.x, top: table.y }}
                >
                  <span className={cn(
                    "text-xs font-bold mb-1",
                    table.status === 'occupied' ? "text-primary" :
                    table.status === 'reserved' ? "text-secondary" :
                    table.status === 'cleaning' ? "text-yellow-400" : "text-text-muted"
                  )}>
                    {table.number}
                  </span>
                  <div className="flex items-center gap-1 text-[10px] text-text-muted font-bold">
                    <Users className="w-2.5 h-2.5" />
                    {table.capacity}
                  </div>
                  
                  {table.status === 'occupied' && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full border-2 border-surface animate-pulse"></div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </main>

        {/* Resizer Handle */}
        <div 
          onMouseDown={startResizing}
          className={cn(
            "w-1 h-full cursor-col-resize hover:bg-primary/50 transition-colors z-30",
            isResizing ? "bg-primary" : "bg-surface-accent"
          )}
        />

        {/* Right Panel: Insights & Details */}
        <aside 
          className="glass border-l border-surface-accent flex flex-col shrink-0"
          style={{ width: `${sidebarWidth}px` }}
        >
          <div className="p-8 border-b border-surface-accent">
            <h3 className="text-xl font-bold text-text-main mb-6">Venue Insights</h3>
            
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="p-4 rounded-2xl bg-surface-soft border border-surface-accent">
                <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">Occupancy</p>
                <p className="text-2xl font-bold text-text-main">{total > 1 ? `${Math.round((occupied / total) * 100)}%` : '—'}</p>
                <div className="flex items-center gap-1 text-[10px] text-primary font-bold mt-2">
                  <TrendingUp className="w-3 h-3" />
                  +4.2%
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-surface-soft border border-surface-accent">
                <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">Avg. Spend</p>
                <p className="text-2xl font-bold text-text-main">$240</p>
                <div className="flex items-center gap-1 text-[10px] text-primary font-bold mt-2">
                  <TrendingUp className="w-3 h-3" />
                  +$12
                </div>
              </div>
            </div>

            <div className="h-48 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={occupancyData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {occupancyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-bold text-text-main">{totalGuests}</span>
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Guests</span>
              </div>
            </div>
          </div>

          <div className="flex-1 p-8 overflow-y-auto no-scrollbar">
            <AnimatePresence mode="wait">
              {selectedTable ? (
                <motion.div
                  key="details"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-bold text-text-main">Table {selectedTable.number} Details</h4>
                    <button 
                      onClick={() => setSelectedTable(null)}
                      className="p-2 rounded-lg hover:bg-surface-soft text-text-muted transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-primary uppercase tracking-widest">Status</p>
                          <p className="text-sm font-bold text-text-main capitalize">{selectedTable.status}</p>
                        </div>
                      </div>
                      {savingCheckin && (
                        <span className="text-[10px] text-text-muted/60 italic">saving…</span>
                      )}
                    </div>

                    <div className="space-y-3">
                      {/* Guest Name — click to edit */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Guest Name</span>
                        {editingGuestName ? (
                          <div className="flex items-center gap-1">
                            <input
                              autoFocus
                              type="text"
                              value={guestNameInput}
                              onChange={(e) => setGuestNameInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveGuestName();
                                if (e.key === 'Escape') setEditingGuestName(false);
                              }}
                              className="w-28 bg-surface-soft border border-surface-accent rounded px-2 py-0.5 text-xs text-text-main focus:outline-none focus:border-primary/50"
                            />
                            <button
                              onClick={handleSaveGuestName}
                              className="text-[10px] font-bold text-primary hover:underline"
                            >
                              OK
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setGuestNameInput(selectedTable.guestName ?? '');
                              setEditingGuestName(true);
                            }}
                            className="flex items-center gap-1 group"
                          >
                            <span className="text-text-main font-bold">
                              {selectedTable.guestName || <span className="text-text-muted/50 italic font-normal">—</span>}
                            </span>
                            <Pencil className="w-3 h-3 text-text-muted/40 group-hover:text-primary transition-colors" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Party Size</span>
                        <span className="text-text-main font-bold">{selectedTable.capacity} Persons</span>
                      </div>
                      {/* Seated At — check-in / check-out */}
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Seated At</span>
                        {selectedTable.seatedAt ? (
                          <div className="flex items-center gap-2">
                            <span className="text-text-main font-bold">{formatSeatedAt(selectedTable.seatedAt)}</span>
                            <button
                              onClick={handleCheckOut}
                              disabled={savingCheckin}
                              className="flex items-center gap-1 px-2 py-0.5 rounded bg-red-400/10 border border-red-400/20 text-red-400 text-[10px] font-bold hover:bg-red-400/20 transition-all disabled:opacity-40"
                            >
                              <LogOut className="w-3 h-3" />
                              Out
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={handleCheckIn}
                            disabled={savingCheckin}
                            className="flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold hover:bg-primary/20 transition-all disabled:opacity-40"
                          >
                            <LogIn className="w-3 h-3" />
                            Check In
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Reserved Bottles */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold text-text-muted uppercase tracking-widest">
                        Bottiglie Prenotate
                      </h5>
                      {savingBottles && (
                        <span className="text-[10px] text-text-muted/60 italic">saving…</span>
                      )}
                    </div>

                    {/* Existing bottles */}
                    {(selectedTable.reservedBottles ?? []).length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {(selectedTable.reservedBottles ?? []).map((bottle, idx) => (
                          <span
                            key={idx}
                            className="flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-lg bg-secondary/10 border border-secondary/20 text-[10px] font-bold text-secondary"
                          >
                            {bottle}
                            <button
                              onClick={() => handleRemoveBottle(idx)}
                              className="w-4 h-4 rounded-full hover:bg-secondary/20 flex items-center justify-center transition-colors"
                              title="Rimuovi"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-text-muted/60 italic">Nessuna bottiglia prenotata</p>
                    )}

                    {/* Add bottle input */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={bottleInput}
                        onChange={(e) => setBottleInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleAddBottle(); }}
                        placeholder="Es. Dom Perignon…"
                        className="flex-1 bg-surface-soft border border-surface-accent rounded-lg px-3 py-2 text-xs text-text-main placeholder:text-text-muted/50 focus:outline-none focus:border-secondary/50 transition-colors"
                      />
                      <button
                        onClick={handleAddBottle}
                        disabled={!bottleInput.trim() || savingBottles}
                        className="px-3 py-2 rounded-lg bg-secondary/20 border border-secondary/30 text-secondary text-xs font-bold hover:bg-secondary/30 transition-all disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h5 className="text-xs font-bold text-text-muted uppercase tracking-widest">Recent Activity</h5>
                    {auditLogs.length === 0 ? (
                      <p className="text-[11px] text-text-muted/60 italic">No recent activity</p>
                    ) : auditLogs.map((log) => {
                      const actionLabels: Record<string, string> = {
                        create: 'Created', update: 'Updated', delete: 'Deleted',
                        publish: 'Published', archive: 'Archived', cancel: 'Cancelled',
                        login: 'Login', logout: 'Logout',
                      };
                      const iconMap: Record<string, { icon: React.FC<{ className?: string }>, color: string }> = {
                        publish: { icon: TrendingUp, color: 'text-green-400' },
                        create:  { icon: CheckCircle2, color: 'text-primary' },
                        delete:  { icon: AlertCircle, color: 'text-red-400' },
                        cancel:  { icon: AlertCircle, color: 'text-red-400' },
                      };
                      const { icon: Icon, color } = iconMap[log.action] ?? { icon: Clock, color: 'text-text-muted' };
                      return (
                        <div key={log.id} className="flex items-center gap-3 p-3 rounded-xl bg-surface-soft border border-surface-accent">
                          <Icon className={cn("w-4 h-4", color)} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-text-main truncate">
                              {actionLabels[log.action] ?? log.action} {log.entityType}
                            </p>
                            <p className="text-[10px] text-text-muted">
                              {format(new Date(log.createdAt), 'dd MMM · HH:mm')}
                            </p>
                          </div>
                          <ChevronRight className="w-3 h-3 text-text-muted/50 flex-shrink-0" />
                        </div>
                      );
                    })}
                  </div>

                  <button className="w-full btn-primary mt-4">
                    Manage Order
                  </button>
                </motion.div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                  <LayoutGrid className="w-12 h-12 text-text-muted mb-4" />
                  <p className="text-sm font-bold text-text-muted">Select a table to view details</p>
                  <p className="text-xs text-text-muted/60 mt-2">Real-time status and guest information will appear here</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </aside>
      </div>
    </div>
  );
};
