import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Search, 
  Filter,
  MapPin,
  Clock,
  Ticket,
  MoreVertical,
  Star
} from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { Event } from '../types';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addDays } from 'date-fns';
import { useVenue } from '../context/VenueContext';

const events: Event[] = [
  {
    id: '1',
    title: 'Neon Nights: Summer Edition',
    date: '2026-04-12',
    time: '22:00',
    venue: 'Skyline Terrace',
    category: 'Nightlife',
    image: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80&w=1000',
    status: 'upcoming',
  },
  {
    id: '2',
    title: 'Jazz & Cocktails',
    date: '2026-04-15',
    time: '19:00',
    venue: 'The Underground Club',
    category: 'Live Music',
    image: 'https://images.unsplash.com/photo-1514525253361-bee8718a340b?auto=format&fit=crop&q=80&w=1000',
    status: 'upcoming',
  },
  {
    id: '3',
    title: 'Executive Gala 2026',
    date: '2026-04-20',
    time: '18:30',
    venue: 'The Grand Ballroom',
    category: 'Corporate',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&q=80&w=1000',
    status: 'upcoming',
  },
];

export const EventsAgenda: React.FC = () => {
  const navigate = useNavigate();
  const { selectedVenue } = useVenue();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'month' | 'week'>('month');

  const filteredEvents = events.filter(e => e.venue === selectedVenue?.name);

  const days = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  });

  return (
    <div className="flex-1 min-h-screen bg-surface">
      <TopBar 
        title={`${selectedVenue?.name || 'Venue'} Agenda`} 
        subtitle={`Manage your venue schedule and featured events for ${selectedVenue?.name || 'your venue'}`} 
      />
      
      <main className="p-8 max-w-7xl mx-auto space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Calendar Section */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass p-8 rounded-2xl border border-surface-accent">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <h3 className="text-xl font-bold text-text-main">{format(currentDate, 'MMMM yyyy')}</h3>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                      className="p-2 rounded-lg hover:bg-surface-soft text-text-muted transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                      className="p-2 rounded-lg hover:bg-surface-soft text-text-muted transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 p-1 rounded-xl bg-surface-soft border border-surface-accent">
                  <button 
                    onClick={() => setView('month')}
                    className={cn(
                      "px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                      view === 'month' ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-text-muted hover:text-text-main"
                    )}
                  >
                    Month
                  </button>
                  <button 
                    onClick={() => setView('week')}
                    className={cn(
                      "px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                      view === 'week' ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-text-muted hover:text-text-main"
                    )}
                  >
                    Week
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-px bg-surface-accent border border-surface-accent rounded-xl overflow-hidden">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div key={day} className="bg-surface-soft p-4 text-center text-[10px] font-bold text-text-muted uppercase tracking-widest">
                    {day}
                  </div>
                ))}
                {days.map((day, i) => {
                  const dayEvents = filteredEvents.filter(e => isSameDay(new Date(e.date), day));
                  return (
                    <div 
                      key={i} 
                      className={cn(
                        "bg-surface-soft min-h-[120px] p-3 border-t border-r border-surface-accent transition-colors hover:bg-surface-accent/50",
                        !isSameMonth(day, currentDate) && "opacity-20"
                      )}
                    >
                      <span className={cn(
                        "text-sm font-bold",
                        isSameDay(day, new Date()) ? "text-primary" : "text-text-muted"
                      )}>
                        {format(day, 'd')}
                      </span>
                      <div className="mt-2 space-y-1">
                        {dayEvents.map(event => (
                          <div 
                            key={event.id}
                            className="px-2 py-1 rounded bg-primary/10 border border-primary/20 text-[10px] font-bold text-primary truncate"
                          >
                            {event.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h4 className="text-lg font-bold text-text-main">Upcoming Events</h4>
              <button className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-widest hover:underline">
                View All Events
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredEvents.map((event, index) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => navigate('/event-editor')}
                  className="glass rounded-2xl overflow-hidden border border-surface-accent group cursor-pointer hover:border-primary/30 transition-all duration-300"
                >
                  <div className="h-40 overflow-hidden relative">
                    <img 
                      src={event.image} 
                      alt={event.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent opacity-60"></div>
                    <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-primary/20 backdrop-blur-md border border-primary/30 text-[10px] font-bold uppercase tracking-widest text-primary">
                      {event.category}
                    </div>
                  </div>
                  <div className="p-6">
                    <h5 className="text-lg font-bold text-text-main mb-4">{event.title}</h5>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 text-xs text-text-muted">
                        <CalendarIcon className="w-4 h-4 text-primary" />
                        {format(new Date(event.date), 'EEEE, MMM do')}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-text-muted">
                        <Clock className="w-4 h-4 text-primary" />
                        {event.time}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-text-muted">
                        <MapPin className="w-4 h-4 text-primary" />
                        {event.venue}
                      </div>
                    </div>
                    <div className="mt-6 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Ticket className="w-4 h-4 text-secondary" />
                        <span className="text-xs font-bold text-text-main">Starting at $45</span>
                      </div>
                      <button className="p-2 rounded-lg bg-surface-soft hover:bg-surface-accent text-text-muted transition-colors">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Featured & Quick Actions */}
          <div className="space-y-8">
            <div className="glass p-8 rounded-2xl border border-surface-accent relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-secondary/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 text-secondary mb-4">
                  <Star className="w-5 h-5 fill-secondary" />
                  <span className="text-xs font-bold uppercase tracking-widest">Featured Event</span>
                </div>
                <h3 className="text-2xl font-bold text-text-main mb-2">Midnight Masquerade</h3>
                <p className="text-sm text-text-muted mb-6">The most anticipated event of the season. Exclusive VIP tables available.</p>
                <div className="p-4 rounded-xl bg-surface-soft border border-surface-accent mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-text-muted">Tickets Sold</span>
                    <span className="text-xs font-bold text-text-main">842 / 1000</span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-accent rounded-full overflow-hidden">
                    <div className="h-full bg-secondary w-[84%]"></div>
                  </div>
                </div>
                <button 
                  onClick={() => navigate('/event-editor')}
                  className="w-full btn-primary"
                >
                  Manage Event
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-bold text-text-muted uppercase tracking-widest">Quick Actions</h4>
              <button 
                onClick={() => navigate('/event-editor')}
                className="w-full flex items-center justify-between p-4 rounded-2xl glass hover:bg-surface-accent transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-text-main">Create Event</p>
                    <p className="text-[10px] text-text-muted">Add a new event to the calendar</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted/40 group-hover:text-primary transition-colors" />
              </button>
              <button className="w-full flex items-center justify-between p-4 rounded-2xl glass hover:bg-surface-accent transition-all group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-secondary/20 flex items-center justify-center text-secondary">
                    <Search className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-text-main">Search Events</p>
                    <p className="text-[10px] text-text-muted">Find past or future events</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted/40 group-hover:text-secondary transition-colors" />
              </button>
              <button className="w-full flex items-center justify-between p-4 rounded-2xl glass hover:bg-surface-accent transition-all group">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-surface-soft flex items-center justify-center text-text-muted">
                    <Filter className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-text-main">Manage Categories</p>
                    <p className="text-[10px] text-text-muted">Edit event types and tags</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted/40 group-hover:text-text-main transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
