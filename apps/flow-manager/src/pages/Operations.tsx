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
  TrendingUp
} from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { Table } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useVenue } from '../context/VenueContext';
import { tableService } from '../shared/data/tables';
import type { EventTable as DbTable } from '../shared/domain/types';

function toUiTable(t: DbTable): Table {
  return {
    id: t.id,
    number: t.tableNumber,
    capacity: t.capacity,
    status: t.status,
    x: t.posX ?? 100,
    y: t.posY ?? 100,
    type: t.tableType,
  };
}

export const Operations: React.FC = () => {
  const { selectedVenue } = useVenue();
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [zoom, setZoom] = useState(1);
  const [sidebarWidth, setSidebarWidth] = useState(384);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    if (!selectedVenue?.id) return;
    tableService
      .listByVenue({ venueId: selectedVenue.id })
      .then((data) => setTables(data.map(toUiTable)))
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
                      <button className="text-[10px] font-bold text-primary uppercase tracking-widest hover:underline">
                        Change
                      </button>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Guest Name</span>
                        <span className="text-text-main font-bold">Mr. Anderson</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Party Size</span>
                        <span className="text-text-main font-bold">{selectedTable.capacity} Persons</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Seated At</span>
                        <span className="text-text-main font-bold">21:15 (1h 24m)</span>
                      </div>
                    </div>
                  </div>

                  {(selectedTable.totalSpend !== undefined || selectedTable.reservedBottles) && (
                    <div className="space-y-4">
                      <h5 className="text-xs font-bold text-text-muted uppercase tracking-widest">Financials & Pre-orders</h5>
                      <div className="grid grid-cols-1 gap-3">
                        {selectedTable.totalSpend !== undefined && (
                          <div className="p-4 rounded-2xl bg-surface-soft border border-surface-accent">
                            <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">Spesa Totale</p>
                            <p className="text-xl font-bold text-primary">${selectedTable.totalSpend.toLocaleString()}</p>
                          </div>
                        )}
                        {selectedTable.reservedBottles && selectedTable.reservedBottles.length > 0 && (
                          <div className="p-4 rounded-2xl bg-surface-soft border border-surface-accent">
                            <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-2">Bottiglie Prenotate</p>
                            <div className="flex flex-wrap gap-2">
                              {selectedTable.reservedBottles.map((bottle, idx) => (
                                <span key={idx} className="px-2 py-1 rounded-lg bg-secondary/10 border border-secondary/20 text-[10px] font-bold text-secondary">
                                  {bottle}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    <h5 className="text-xs font-bold text-text-muted uppercase tracking-widest">Recent Activity</h5>
                    {[
                      { icon: CheckCircle2, text: 'Bottle service delivered', time: '22:15', color: 'text-green-400' },
                      { icon: AlertCircle, text: 'Requested assistance', time: '22:08', color: 'text-primary' },
                      { icon: Clock, text: 'Table seated', time: '21:15', color: 'text-text-muted' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-surface-soft border border-surface-accent">
                        <item.icon className={cn("w-4 h-4", item.color)} />
                        <div className="flex-1">
                          <p className="text-xs font-bold text-text-main">{item.text}</p>
                          <p className="text-[10px] text-text-muted">{item.time}</p>
                        </div>
                        <ChevronRight className="w-3 h-3 text-text-muted/50" />
                      </div>
                    ))}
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
