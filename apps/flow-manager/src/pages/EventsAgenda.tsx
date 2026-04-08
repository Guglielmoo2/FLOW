import React, { useEffect, useRef, useState } from 'react';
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
  Star,
  X,
  FileText,
  StickyNote,
} from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { Event } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isToday } from 'date-fns';
import { useVenue } from '../context/VenueContext';
import { eventService } from '../shared/data/events';
import { calendarNotesService } from '../shared/data/calendarNotes';
import { ticketService } from '../shared/data/tickets';
import type { Event as DbEvent, TicketTier } from '../shared/domain/types';

function toUiEvent(e: DbEvent, venueName: string): Event {
  const statusMap: Record<string, Event['status']> = {
    published: 'upcoming',
    draft: 'upcoming',
    archived: 'completed',
    cancelled: 'completed',
  };
  return {
    id: e.id,
    title: e.title,
    date: e.date ?? '',
    time: e.startTime ?? '',
    venue: venueName,
    category: e.category ?? '',
    image: e.imageUrl ?? '',
    status: statusMap[e.status] ?? 'upcoming',
  };
}

export const EventsAgenda: React.FC = () => {
  const navigate = useNavigate();
  const { selectedVenue } = useVenue();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'month' | 'week'>('month');
  const [events, setEvents] = useState<Event[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  // Map: eventId → TicketTier[] (for min price + featured ticket count)
  const [tiersByEvent, setTiersByEvent] = useState<Record<string, TicketTier[]>>({});

  useEffect(() => {
    if (!selectedVenue?.id) return;
    setLoadingEvents(true);
    Promise.all([
      eventService.listByVenue({ venueId: selectedVenue.id }),
      ticketService.listByVenue(selectedVenue.id),
    ])
      .then(([evData, tiers]) => {
        setEvents(evData.map((e) => toUiEvent(e, selectedVenue.name)));
        const map: Record<string, TicketTier[]> = {};
        tiers.forEach((t) => {
          if (!map[t.eventId]) map[t.eventId] = [];
          map[t.eventId].push(t);
        });
        setTiersByEvent(map);
      })
      .catch(console.error)
      .finally(() => setLoadingEvents(false));
  }, [selectedVenue?.id]);

  const filteredEvents = events;

  // Featured event: first upcoming event by date
  const today = format(new Date(), 'yyyy-MM-dd');
  const featuredEvent = filteredEvents.find(
    (e) => e.status === 'upcoming' && e.date >= today
  ) ?? filteredEvents.find((e) => e.status === 'upcoming') ?? null;

  const featuredTiers = featuredEvent ? (tiersByEvent[featuredEvent.id] ?? []) : [];
  const featuredSold = featuredTiers.reduce((s, t) => s + t.quantitySold, 0);
  const featuredCapacity = featuredTiers.reduce((s, t) => s + t.quantityTotal, 0);

  // Day selection
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  // savedNotes: notes persisted in DB, keyed by 'yyyy-MM-dd'
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>({});
  // draftNote: current textarea content (separate from saved)
  const [draftNote, setDraftNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Load notes for current month whenever venue or month changes
  useEffect(() => {
    if (!selectedVenue?.id) return;
    const from = format(startOfMonth(currentDate), 'yyyy-MM-dd');
    const to   = format(endOfMonth(currentDate),   'yyyy-MM-dd');
    calendarNotesService
      .listByVenue(selectedVenue.id, from, to)
      .then(notes => {
        const map: Record<string, string> = {};
        notes.forEach(n => { map[n.noteDate] = n.body; });
        setSavedNotes(map);
      })
      .catch(console.error);
  }, [selectedVenue?.id, currentDate]);

  const selectedKey = selectedDay ? format(selectedDay, 'yyyy-MM-dd') : null;
  const selectedDayEvents = selectedDay
    ? filteredEvents.filter(e => e.date && isSameDay(new Date(e.date), selectedDay))
    : [];

  const handleDayClick = (day: Date) => {
    if (selectedDay && isSameDay(day, selectedDay)) {
      setSelectedDay(null);
    } else {
      setSelectedDay(day);
      setDraftNote(''); // always start with empty textarea
      setTimeout(() => noteRef.current?.focus(), 150);
    }
  };

  const handleSaveNote = async () => {
    if (!selectedVenue?.id || !selectedKey || !draftNote.trim()) return;
    setSavingNote(true);
    try {
      await calendarNotesService.upsert(selectedVenue.id, selectedKey, draftNote.trim());
      // Move draft into saved display, clear textarea
      setSavedNotes(prev => ({ ...prev, [selectedKey]: draftNote.trim() }));
      setDraftNote('');
    } catch (err) {
      console.error('[Agenda] note save failed', err);
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async () => {
    if (!selectedVenue?.id || !selectedKey) return;
    await calendarNotesService.upsert(selectedVenue.id, selectedKey, '');
    setSavedNotes(prev => {
      const next = { ...prev };
      delete next[selectedKey];
      return next;
    });
  };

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
        {loadingEvents && (
          <p className="text-text-muted text-sm">Loading events…</p>
        )}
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
                  const dayEvents = filteredEvents.filter(e => e.date && isSameDay(new Date(e.date), day));
                  const isSelected = selectedDay ? isSameDay(day, selectedDay) : false;
                  const isDayToday = isToday(day);
                  const key = format(day, 'yyyy-MM-dd');
                  const hasNote = Boolean(savedNotes[key]?.trim());

                  return (
                    <div
                      key={i}
                      onClick={() => handleDayClick(day)}
                      className={cn(
                        "bg-surface-soft min-h-[120px] p-3 border-t border-r border-surface-accent transition-all duration-150 cursor-pointer select-none",
                        !isSameMonth(day, currentDate) && "opacity-20 pointer-events-none",
                        isSelected
                          ? "bg-primary/10 border-primary/30 ring-1 ring-inset ring-primary/30"
                          : "hover:bg-surface-accent/50"
                      )}
                    >
                      {/* Day number */}
                      <div className="flex items-center justify-between">
                        <span className={cn(
                          "w-7 h-7 flex items-center justify-center rounded-full text-sm font-bold transition-colors",
                          isSelected && isDayToday  ? "bg-primary text-white" :
                          isSelected               ? "bg-primary/20 text-primary" :
                          isDayToday               ? "bg-primary text-white" :
                                                     "text-text-muted"
                        )}>
                          {format(day, 'd')}
                        </span>
                        {hasNote && (
                          <StickyNote className="w-3 h-3 text-secondary opacity-70 flex-shrink-0" />
                        )}
                      </div>

                      {/* Events */}
                      <div className="mt-2 space-y-1">
                        {dayEvents.map(event => (
                          <div
                            key={event.id}
                            onClick={e => { e.stopPropagation(); navigate(`/event-editor?eventId=${event.id}`); }}
                            className="px-2 py-1 rounded bg-primary/10 border border-primary/20 text-[10px] font-bold text-primary truncate hover:bg-primary/20 transition-colors"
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
                  onClick={() => navigate(`/event-editor?eventId=${event.id}`)}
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
                        {(() => {
                          const tiers = tiersByEvent[event.id] ?? [];
                          if (tiers.length === 0) return <span className="text-xs font-bold text-text-muted">No tickets</span>;
                          const min = tiers.reduce((m, t) => Math.min(m, Number(t.price)), Infinity);
                          return <span className="text-xs font-bold text-text-main">Starting at €{min}</span>;
                        })()}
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

          {/* Right column: day detail (when selected) OR featured/actions */}
          <div className="space-y-8">
            <AnimatePresence mode="wait">
              {selectedDay ? (
                /* ── Day Detail Panel ── */
                <motion.div
                  key="day-detail"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.18 }}
                  className="glass rounded-2xl border border-primary/30 overflow-hidden"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between p-6 pb-4 border-b border-surface-accent">
                    <div>
                      <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">
                        {format(selectedDay, 'EEEE')}
                      </p>
                      <h3 className="text-3xl font-black text-text-main leading-none">
                        {format(selectedDay, 'd')}
                      </h3>
                      <p className="text-sm text-text-muted mt-1">
                        {format(selectedDay, 'MMMM yyyy')}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedDay(null)}
                      className="p-1.5 rounded-lg hover:bg-surface-soft text-text-muted hover:text-text-main transition-colors mt-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Events on this day */}
                  <div className="p-6 space-y-3">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">
                      Events
                    </p>
                    {selectedDayEvents.length === 0 ? (
                      <p className="text-sm text-text-muted/60 italic">No events scheduled</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedDayEvents.map(event => (
                          <button
                            key={event.id}
                            onClick={() => navigate(`/event-editor?eventId=${event.id}`)}
                            className="w-full flex items-center gap-3 p-3 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/20 transition-all group text-left"
                          >
                            <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-text-main truncate">{event.title}</p>
                              {event.time && (
                                <p className="text-[10px] text-text-muted flex items-center gap-1 mt-0.5">
                                  <Clock className="w-3 h-3" /> {event.time}
                                </p>
                              )}
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-text-muted/40 group-hover:text-primary transition-colors flex-shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Note */}
                  <div className="px-6 pb-6 space-y-3">
                    <div className="flex items-center gap-2">
                      <StickyNote className="w-3.5 h-3.5 text-secondary" />
                      <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">
                        Note
                      </p>
                    </div>

                    {/* Saved note display card */}
                    {selectedKey && savedNotes[selectedKey] && (
                      <div className="relative p-4 rounded-xl bg-secondary/10 border border-secondary/25">
                        <p className="text-sm text-text-main leading-relaxed whitespace-pre-wrap pr-6">
                          {savedNotes[selectedKey]}
                        </p>
                        <button
                          onClick={handleDeleteNote}
                          title="Delete note"
                          className="absolute top-2.5 right-2.5 p-1 rounded-lg hover:bg-surface-soft text-text-muted hover:text-red-400 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Draft textarea */}
                    <textarea
                      ref={noteRef}
                      rows={3}
                      placeholder={selectedKey && savedNotes[selectedKey] ? 'Replace note…' : 'Add a note for this day…'}
                      value={draftNote}
                      onChange={e => setDraftNote(e.target.value)}
                      className="w-full bg-surface-soft border border-surface-accent rounded-xl px-4 py-3 text-sm text-text-main placeholder:text-text-muted/50 resize-none outline-none focus:border-primary/50 transition-colors leading-relaxed"
                    />
                    <button
                      onClick={handleSaveNote}
                      disabled={savingNote || !draftNote.trim()}
                      className="w-full py-2.5 rounded-xl bg-secondary/20 border border-secondary/30 text-secondary text-xs font-bold hover:bg-secondary/30 transition-all disabled:opacity-40 flex items-center justify-center gap-2"
                    >
                      <StickyNote className="w-3.5 h-3.5" />
                      {savingNote ? 'Saving…' : 'Save Note'}
                    </button>
                    <button
                      onClick={() => navigate(`/event-editor?date=${format(selectedDay, 'yyyy-MM-dd')}`)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-surface-accent text-xs font-bold text-text-muted hover:border-primary/40 hover:text-primary transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create event on this day
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* ── Default: Featured + Quick Actions ── */
                <motion.div
                  key="default"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-8"
                >
                  <div className="glass p-8 rounded-2xl border border-surface-accent relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-secondary/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
                    <div className="relative z-10">
                      <div className="flex items-center gap-2 text-secondary mb-4">
                        <Star className="w-5 h-5 fill-secondary" />
                        <span className="text-xs font-bold uppercase tracking-widest">Featured Event</span>
                      </div>
                      {featuredEvent ? (
                        <>
                          <h3 className="text-2xl font-bold text-text-main mb-2">{featuredEvent.title}</h3>
                          {featuredEvent.date && (
                            <p className="text-sm text-text-muted mb-4">
                              {format(new Date(featuredEvent.date), 'EEEE, MMM do')}
                              {featuredEvent.time ? ` · ${featuredEvent.time}` : ''}
                            </p>
                          )}
                          {featuredCapacity > 0 && (
                            <div className="p-4 rounded-xl bg-surface-soft border border-surface-accent mb-6">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-text-muted">Tickets Sold</span>
                                <span className="text-xs font-bold text-text-main">
                                  {featuredSold} / {featuredCapacity}
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-surface-accent rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-secondary transition-all duration-700"
                                  style={{ width: `${Math.round((featuredSold / featuredCapacity) * 100)}%` }}
                                />
                              </div>
                            </div>
                          )}
                          <button
                            onClick={() => navigate(`/event-editor?eventId=${featuredEvent.id}`)}
                            className="w-full btn-primary"
                          >
                            Manage Event
                          </button>
                        </>
                      ) : (
                        <div className="text-center py-4">
                          <p className="text-sm text-text-muted mb-4">No upcoming events</p>
                          <button
                            onClick={() => navigate('/event-editor')}
                            className="w-full btn-primary"
                          >
                            Create Event
                          </button>
                        </div>
                      )}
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
};
