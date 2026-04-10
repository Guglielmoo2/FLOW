import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  ChevronLeft, 
  ChevronRight, 
  Save, 
  Eye, 
  Image as ImageIcon, 
  Calendar, 
  Clock, 
  Ticket, 
  Plus, 
  Trash2,
  CheckCircle2,
  Info,
  LayoutGrid,
  FileText,
  Users,
  Sparkles,
  Building2,
  Music,
  Star,
  MapPin,
  Wine,
  Utensils,
  PlayCircle,
  X,
  MoreVertical,
  TrendingUp,
  Zap,
  ShieldAlert,
  Timer,
  XCircle,
  UserMinus,
  UserPlus,
  Grid,
  Settings,
  LogOut,
  LayoutDashboard,
  BrainCircuit,
  Send,
  Loader2,
  Bot,
  User,
  ChevronDown,
  GripVertical,
  Type,
  Layers,
  Monitor,
  Smartphone,
  Undo2,
  Redo2,
  Search,
  Home
} from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useVenue } from '../context/VenueContext';
import { useSidebar } from '../context/SidebarContext';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { eventService } from '../shared/data/events';
import { auditService } from '../shared/data/audit';
import type { Event as DbEvent } from '../shared/domain/types';

const steps = [
  { id: 'basics', label: 'Basics', icon: FileText },
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'time', label: 'Time', icon: Clock },
  { id: 'tables', label: 'Tables', icon: LayoutGrid },
  { id: 'tickets', label: 'Tickets', icon: Ticket },
  { id: 'staff', label: 'Staff', icon: Users },
];

function dbEventToFormData(e: DbEvent, venueName: string) {
  return {
    title:       e.title,
    description: e.description ?? '',
    type:        'Night Party',
    category:    e.category ?? 'Nightlife',
    venue:       venueName,
    date:        e.date ?? '',
    startTime:   e.startTime ?? '20:00',
    endTime:     e.endTime ?? '04:00',
    tags:        [] as string[],
    videoUrl:    '',
    tickets:     [] as { id: number; type: string; price: number; sold: number; total: number; status: string }[],
    tables:      [] as { id: number; type: string; price: number; limit: number; tier: string }[],
    staff:       [] as { id: number; name: string; role: string; status: string; type: string; image: string }[],
  };
}

export const EventEditor: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId') ?? undefined;
  const isEditMode = Boolean(eventId);

  const { selectedVenue } = useVenue();
  const { isCollapsed, setIsCollapsed } = useSidebar();
  const [loadingEvent, setLoadingEvent] = useState(isEditMode);
  const [currentStep, setCurrentStep] = useState(0);
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [showSectionPicker, setShowSectionPicker] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [savedTemplates, setSavedTemplates] = useState<{ name: string; sections: any; formData: any }[]>([]);

  const [sections, setSections] = useState([
    { id: 'header', label: 'Header', type: 'system', expanded: true, items: [
      { id: 'announcement', label: 'Announcement Bar', icon: FileText },
      { id: 'nav', label: 'Navigation', icon: Grid }
    ]},
    { id: 'template', label: 'Template', type: 'user', expanded: true, items: [
      { id: 'hero', label: 'Hero Banner', icon: ImageIcon },
      { id: 'basics', label: 'Event Basics', icon: FileText },
      { id: 'media', label: 'Gallery', icon: ImageIcon },
      { id: 'time', label: 'Schedule', icon: Clock },
      { id: 'tables', label: 'Floor Plan', icon: LayoutGrid },
      { id: 'tickets', label: 'Tickets', icon: Ticket },
    ]},
    { id: 'footer', label: 'Footer', type: 'system', expanded: true, items: [
      { id: 'footer-main', label: 'Footer', icon: Building2 }
    ]}
  ]);

  const contentTypes = [
    {
      group: 'Banner',
      items: [
        { id: 'hero', label: 'Hero', icon: ImageIcon },
        { id: 'hero-bottom', label: 'Hero: Allineato in basso', icon: ImageIcon },
        { id: 'hero-marquee', label: 'Hero: Marquee', icon: Zap },
        { id: 'logo-large', label: 'Logo grande', icon: Building2 },
        { id: 'slideshow-layered', label: 'Presentazione a livelli', icon: Layers },
        { id: 'slideshow-fullscreen', label: 'Presentazione: A schermo intero', icon: Monitor },
        { id: 'slideshow-box', label: 'Presentazione: Riquadro', icon: Grid },
        { id: 'split-showcase', label: 'Vetrina divisa', icon: LayoutGrid },
      ]
    },
    {
      group: 'Collezioni',
      items: [
        { id: 'coll-bento', label: 'Elenco delle collezioni: Bento', icon: Grid },
        { id: 'coll-carousel', label: 'Elenco delle collezioni: Carosello', icon: PlayCircle },
        { id: 'coll-editorial', label: 'Elenco delle collezioni: Editoriale', icon: FileText },
        { id: 'coll-grid', label: 'Elenco delle collezioni: Griglia', icon: LayoutGrid },
        { id: 'coll-spotlight', label: 'Link delle collezioni: Spotlight', icon: Star },
        { id: 'coll-text', label: 'Link delle collezioni: Testo', icon: Type },
      ]
    },
    {
      group: 'Layout',
      items: [
        { id: 'divider', label: 'Divisore', icon: MoreVertical },
        { id: 'custom-liquid', label: 'Liquid personalizzato', icon: BrainCircuit },
        { id: 'custom-section', label: 'Sezione personalizzata', icon: Plus },
      ]
    },
    {
      group: 'Testo',
      items: [
        { id: 'quote', label: 'Citazione in evidenza', icon: Star },
        { id: 'faq', label: 'Domande frequenti', icon: Info },
        { id: 'icons-text', label: 'Icone con testo', icon: LayoutGrid },
        { id: 'marquee', label: 'Marquee', icon: Zap },
        { id: 'multicol', label: 'Multicolonna', icon: Grid },
        { id: 'rich-text', label: 'Rich text', icon: Type },
      ]
    }
  ];

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'Night Party',
    category: 'Nightlife',
    venue: selectedVenue?.name || 'Skyline Terrace',
    date: '2024-06-14',
    startTime: '20:00',
    endTime: '04:00',
    tags: ['House', 'Electronic', 'VIP'],
    videoUrl: '',
    tickets: [
      { id: 1, type: 'Early Bird', price: 45, sold: 85, total: 100, status: 'Active' },
      { id: 2, type: 'General Admission', price: 75, sold: 122, total: 350, status: 'Active' },
      { id: 3, type: 'VIP Entry', price: 250, sold: 12, total: 50, status: 'Premium' },
    ],
    tables: [
      { id: 1, type: 'Standard Table', price: 250, limit: 6, tier: 'Tier 01 • Main Hall' },
      { id: 2, type: 'VIP Table', price: 850, limit: 10, tier: 'High Demand Tier' },
    ],
    staff: [
      { id: 1, name: 'Sarah Jenkins', role: 'Host Manager', status: 'Active', type: 'PRIMARY', image: 'https://picsum.photos/seed/sarah/100/100' },
      { id: 2, name: 'Marcus Thorne', role: 'PR Specialist', status: 'Active', type: 'SECONDARY', image: 'https://picsum.photos/seed/marcus/100/100' },
    ]
  });

  // Load existing event in edit mode
  useEffect(() => {
    if (!eventId) return;
    setLoadingEvent(true);
    setLoadError(null);
    eventService.getById(eventId)
      .then((event) => {
        if (!event) {
          setLoadError('Evento non trovato. Potrebbe essere stato eliminato.');
          return;
        }
        setLoadedEvent(event);
        const loaded = dbEventToFormData(event, selectedVenue?.name ?? '');
        setFormData(loaded);
        // Reset history so undo doesn't go back to the empty/mock form
        setHistory([{ formData: JSON.parse(JSON.stringify(loaded)), sections: JSON.parse(JSON.stringify(sections)) }]);
        setHistoryIndex(0);
      })
      .catch((err) => {
        console.error('[EventEditor] load failed', err);
        setLoadError('Errore nel caricamento dell\'evento. Riprova o torna all\'agenda.');
      })
      .finally(() => setLoadingEvent(false));
  }, [eventId, selectedVenue?.id]);

  // Undo/Redo History
  const [history, setHistory] = useState<{ formData: any; sections: any }[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isInternalUpdate = React.useRef(false);

  // Initialize history (create mode only — edit mode initializes after load)
  React.useEffect(() => {
    if (historyIndex === -1 && !isEditMode) {
      setHistory([{ formData: JSON.parse(JSON.stringify(formData)), sections: JSON.parse(JSON.stringify(sections)) }]);
      setHistoryIndex(0);
    }
  }, []);

  // Track changes
  React.useEffect(() => {
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const currentSnapshot = { formData, sections };
      const lastSnapshot = history[historyIndex];

      if (lastSnapshot && JSON.stringify(currentSnapshot) === JSON.stringify(lastSnapshot)) {
        return;
      }

      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(JSON.parse(JSON.stringify(currentSnapshot)));
      if (newHistory.length > 50) newHistory.shift();
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }, 500);

    return () => clearTimeout(timer);
  }, [formData, sections]);

  const undo = () => {
    if (historyIndex > 0) {
      isInternalUpdate.current = true;
      const prev = history[historyIndex - 1];
      setFormData(prev.formData);
      setSections(prev.sections);
      setHistoryIndex(historyIndex - 1);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      isInternalUpdate.current = true;
      const next = history[historyIndex + 1];
      setFormData(next.formData);
      setSections(next.sections);
      setHistoryIndex(historyIndex + 1);
    }
  };

  // AI Event Listeners
  React.useEffect(() => {
    const handleAutoEdit = (e: any) => {
      // Simulate AI auto-edit
      setFormData(prev => ({
        ...prev,
        title: "AI Optimized: " + (prev.title || "New Event"),
        description: "This event has been automatically optimized by Flow AI for maximum engagement and conversion."
      }));
    };

    const handleAutoCreate = (e: any) => {
      // Simulate AI auto-create
      setFormData({
        title: "Summer Rooftop Gala",
        description: "An exclusive evening of music, cocktails, and networking under the stars.",
        type: "Gala",
        category: "Networking",
        venue: selectedVenue?.name || "Skyline Terrace",
        date: "2024-08-15",
        startTime: "19:00",
        endTime: "01:00",
        tags: ["Gala", "Luxury", "Networking"],
        videoUrl: "",
        tickets: [
          { id: 1, type: "Early Bird", price: 120, sold: 0, total: 50, status: "Active" },
          { id: 2, type: "General Admission", price: 180, sold: 0, total: 150, status: "Active" },
          { id: 3, type: "VIP Table", price: 1200, sold: 0, total: 10, status: "Premium" },
        ],
        tables: [
          { id: 1, type: "VIP Lounge", price: 1200, limit: 8, tier: "Premium" },
        ],
        staff: []
      });
      
      // Add some default sections
      setSections([
        { id: 'header', label: 'Header', type: 'system', expanded: true, items: [
          { id: 'announcement', label: 'Announcement Bar', icon: FileText },
          { id: 'nav', label: 'Navigation', icon: Grid }
        ]},
        { id: 'template', label: 'Template', type: 'user', expanded: true, items: [
          { id: 'hero', label: 'Hero Banner', icon: ImageIcon },
          { id: 'basics', label: 'Event Basics', icon: FileText },
          { id: 'media', label: 'Gallery', icon: ImageIcon },
          { id: 'tickets', label: 'Tickets', icon: Ticket },
        ]},
        { id: 'footer', label: 'Footer', type: 'system', expanded: true, items: [
          { id: 'footer-main', label: 'Footer', icon: Building2 }
        ]}
      ]);
    };

    window.addEventListener('flow-ai-auto-edit', handleAutoEdit);
    window.addEventListener('flow-ai-auto-create', handleAutoCreate);

    return () => {
      window.removeEventListener('flow-ai-auto-edit', handleAutoEdit);
      window.removeEventListener('flow-ai-auto-create', handleAutoCreate);
    };
  }, [selectedVenue]);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedEvent, setLoadedEvent] = useState<DbEvent | null>(null);

  const [publishing, setPublishing] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  const handlePublish = async () => {
    if (!selectedVenue?.id || !formData.title.trim()) return;
    setPublishing(true);
    setPublishError(null);
    try {
      if (isEditMode && eventId) {
        // ── Edit mode: update existing event ──────────────
        // Preserve the event's existing status and visibility — "Save Changes"
        // should not accidentally publish a draft or change visibility.
        const editPayload = {
          title:       formData.title,
          description: formData.description || undefined,
          category:    formData.category || undefined,
          status:      loadedEvent?.status ?? 'published' as const,
          visibility:  loadedEvent?.visibility ?? 'public' as const,
          date:        formData.date || undefined,
          startTime:   formData.startTime || undefined,
          endTime:     formData.endTime || undefined,
        };
        const updated = await eventService.update(eventId, editPayload);
        await auditService.write({
          venueId:    selectedVenue.id,
          entityType: 'event',
          entityId:   updated.id,
          action:     'update',
          beforeJson: loadedEvent ? { title: loadedEvent.title, status: loadedEvent.status } : undefined,
          afterJson:  { title: updated.title, status: updated.status },
        });
        setPublishedId(updated.id);
      } else {
        // ── Create mode: new event ─────────────────────────
        const createPayload = {
          title:       formData.title,
          description: formData.description || undefined,
          category:    formData.category || undefined,
          status:      'published' as const,
          visibility:  'public' as const,
          date:        formData.date || undefined,
          startTime:   formData.startTime || undefined,
          endTime:     formData.endTime || undefined,
        };
        const created = await eventService.create({ venueId: selectedVenue.id, ...createPayload });
        await auditService.write({
          venueId:    selectedVenue.id,
          entityType: 'event',
          entityId:   created.id,
          action:     'publish',
          afterJson:  { title: created.title, status: created.status },
        });
        setPublishedId(created.id);
      }
    } catch (err) {
      console.error('[EventEditor] save failed', err);
      setPublishError('Salvataggio fallito — controlla la console per i dettagli.');
    } finally {
      setPublishing(false);
    }
  };

  const handleSaveTemplate = () => {
    if (!templateName.trim()) return;
    const newTemplate = {
      name: templateName,
      sections: JSON.parse(JSON.stringify(sections)),
      formData: JSON.parse(JSON.stringify(formData))
    };
    setSavedTemplates(prev => [...prev, newTemplate]);
    setTemplateName('');
    setShowSaveModal(false);
    // In a real app, this would be persisted to a database
    console.log("Template Saved:", newTemplate);
  };

  const loadTemplate = (template: any) => {
    setSections(template.sections);
    setFormData(template.formData);
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 0));

  const renderPreview = () => {
    const templateSection = sections.find(s => s.id === 'template');
    
    return (
      <div className="space-y-0">
        {/* Announcement Bar */}
        <div 
          className={cn(
            "bg-primary text-white py-2 px-4 text-center text-[10px] font-bold uppercase tracking-widest transition-all",
            activeSection === 'announcement' && "ring-2 ring-primary ring-inset ring-offset-2 ring-offset-surface"
          )}
        >
          Free entry for early birds before 10 PM!
        </div>

        {/* Navigation */}
        <nav 
          className={cn(
            "h-20 border-b border-surface-accent flex items-center justify-between px-8 bg-surface transition-all",
            activeSection === 'nav' && "ring-2 ring-primary ring-inset"
          )}
        >
          <div className="text-xl font-black tracking-tighter">SKYLINE</div>
          <div className="flex gap-6">
            {['Home', 'Gallery', 'Tickets', 'Contact'].map(link => (
              <span key={link} className="text-xs font-bold text-text-muted hover:text-text-main cursor-pointer">{link}</span>
            ))}
          </div>
          <button className="px-4 py-2 bg-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-lg">Book Now</button>
        </nav>

        {/* Dynamic Template Sections */}
        {templateSection?.items.map((item) => {
          if (item.id === 'hero') {
            return (
              <section 
                key={item.id}
                className={cn(
                  "relative h-[500px] bg-surface-soft overflow-hidden flex items-center justify-center transition-all",
                  activeSection === 'hero' && "ring-2 ring-primary ring-inset"
                )}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent z-10" />
                <img 
                  src="https://picsum.photos/seed/party/1200/800" 
                  alt="Hero" 
                  className="absolute inset-0 w-full h-full object-cover opacity-60"
                  referrerPolicy="no-referrer"
                />
                <div className="relative z-20 text-center p-8 max-w-2xl">
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <span className="text-primary text-[10px] font-bold uppercase tracking-[0.3em] mb-4 block">Exclusive Event</span>
                    <h1 className="text-6xl font-black text-white mb-6 leading-tight tracking-tighter">
                      {formData.title || 'Vibrant Night Experience'}
                    </h1>
                    <p className="text-white/70 text-lg mb-8 font-medium">
                      {formData.description || 'Join us for an unforgettable night of music, lights, and energy at the city\'s most exclusive venue.'}
                    </p>
                    <div className="flex items-center justify-center gap-4">
                      <button className="px-8 py-3 bg-primary text-white text-xs font-bold rounded-full shadow-xl shadow-primary/30 hover:scale-105 transition-transform">Get Tickets</button>
                      <button className="px-8 py-3 bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-bold rounded-full hover:bg-white/20 transition-all">Learn More</button>
                    </div>
                  </motion.div>
                </div>
              </section>
            );
          }

          if (item.id === 'basics') {
            return (
              <section 
                key={item.id}
                className={cn(
                  "py-20 px-12 bg-surface transition-all",
                  activeSection === 'basics' && "ring-2 ring-primary ring-inset"
                )}
              >
                <div className="max-w-4xl mx-auto grid grid-cols-3 gap-12">
                  <div className="col-span-2 space-y-6">
                    <h2 className="text-3xl font-black text-text-main tracking-tight">About the Event</h2>
                    <p className="text-text-muted leading-relaxed text-lg">
                      {formData.description || 'Experience the pinnacle of nightlife with our carefully curated event. We bring together top-tier DJs, immersive visual experiences, and a crowd that knows how to celebrate. Don\'t miss out on the most talked-about party of the season.'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {formData.tags.map(tag => (
                        <span key={tag} className="px-3 py-1 bg-surface-soft border border-surface-accent rounded-full text-[10px] font-bold text-text-muted uppercase tracking-wider">#{tag}</span>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-8">
                    <div className="p-6 bg-surface-soft rounded-2xl border border-surface-accent space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                          <Calendar className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Date</p>
                          <p className="text-sm font-bold text-text-main">{formData.date}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                          <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Time</p>
                          <p className="text-sm font-bold text-text-main">{formData.startTime} - {formData.endTime}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                          <MapPin className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Location</p>
                          <p className="text-sm font-bold text-text-main">{formData.venue}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (item.id === 'media') {
            return (
              <section 
                key={item.id}
                className={cn(
                  "py-20 px-12 bg-surface-soft transition-all",
                  activeSection === 'media' && "ring-2 ring-primary ring-inset"
                )}
              >
                <div className="max-w-6xl mx-auto space-y-12">
                  <div className="text-center">
                    <h2 className="text-3xl font-black text-text-main tracking-tight mb-2">Visual Experience</h2>
                    <p className="text-text-muted">A glimpse into the atmosphere we create</p>
                  </div>
                  <div className="grid grid-cols-4 gap-4 h-[600px]">
                    <div className="col-span-2 row-span-2 rounded-3xl overflow-hidden border border-surface-accent">
                      <img src="https://picsum.photos/seed/party1/800/800" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="rounded-2xl overflow-hidden border border-surface-accent">
                      <img src="https://picsum.photos/seed/party2/400/400" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="rounded-2xl overflow-hidden border border-surface-accent">
                      <img src="https://picsum.photos/seed/party3/400/400" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="col-span-2 rounded-2xl overflow-hidden border border-surface-accent">
                      <img src="https://picsum.photos/seed/party4/800/400" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (item.id === 'tickets') {
            return (
              <section 
                key={item.id}
                className={cn(
                  "py-20 px-12 bg-surface transition-all",
                  activeSection === 'tickets' && "ring-2 ring-primary ring-inset"
                )}
              >
                <div className="max-w-5xl mx-auto space-y-12">
                  <div className="flex items-end justify-between">
                    <div>
                      <h2 className="text-3xl font-black text-text-main tracking-tight mb-2">Choose Your Access</h2>
                      <p className="text-text-muted">Select the ticket that fits your vibe</p>
                    </div>
                    <div className="flex gap-2">
                      <button className="px-4 py-2 bg-surface-soft border border-surface-accent rounded-lg text-xs font-bold text-text-muted">General</button>
                      <button className="px-4 py-2 bg-primary/10 border border-primary/20 rounded-lg text-xs font-bold text-primary">VIP Experience</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-6">
                    {formData.tickets.map(ticket => (
                      <div key={ticket.id} className="p-8 bg-surface border border-surface-accent rounded-3xl hover:border-primary/30 transition-all group relative overflow-hidden">
                        {ticket.status === 'Premium' && (
                          <div className="absolute top-4 right-4 px-2 py-1 bg-primary/10 text-primary text-[8px] font-black uppercase tracking-widest rounded">Premium</div>
                        )}
                        <h3 className="text-lg font-black text-text-main mb-1">{ticket.type}</h3>
                        <div className="flex items-baseline gap-1 mb-6">
                          <span className="text-3xl font-black text-text-main">${ticket.price}</span>
                          <span className="text-xs text-text-muted">/ person</span>
                        </div>
                        <div className="space-y-4 mb-8">
                          <div className="flex items-center gap-2 text-xs text-text-muted">
                            <CheckCircle2 className="w-4 h-4 text-primary" />
                            <span>Entry to main hall</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-text-muted">
                            <CheckCircle2 className="w-4 h-4 text-primary" />
                            <span>Welcome drink included</span>
                          </div>
                        </div>
                        <button className="w-full py-3 bg-surface-soft group-hover:bg-primary group-hover:text-white border border-surface-accent group-hover:border-primary rounded-xl text-xs font-bold transition-all">Select Ticket</button>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          // Placeholder for newly added sections
          return (
            <section 
              key={item.id}
              className={cn(
                "py-20 px-12 border-b border-surface-accent transition-all flex flex-col items-center justify-center text-center bg-surface",
                activeSection === item.id && "ring-2 ring-primary ring-inset"
              )}
            >
              <div className="w-16 h-16 rounded-2xl bg-surface-soft border border-surface-accent flex items-center justify-center text-text-muted mb-4">
                <item.icon className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-text-main mb-2">{item.label}</h3>
              <p className="text-text-muted max-w-sm">This is a placeholder for the {item.label} section. You can customize its content in the settings panel.</p>
            </section>
          );
        })}

        {/* Footer */}
        <footer 
          className={cn(
            "py-20 px-12 bg-surface border-t border-surface-accent transition-all",
            activeSection === 'footer-main' && "ring-2 ring-primary ring-inset"
          )}
        >
          <div className="max-w-6xl mx-auto grid grid-cols-4 gap-12">
            <div className="col-span-2 space-y-6">
              <div className="text-2xl font-black tracking-tighter">SKYLINE</div>
              <p className="text-text-muted max-w-sm">The ultimate destination for nightlife enthusiasts. Join us for the most exclusive events in the city.</p>
              <div className="flex gap-4">
                {/* Social icons placeholder */}
                {[1,2,3,4].map(i => <div key={i} className="w-8 h-8 rounded-full bg-surface-soft border border-surface-accent" />)}
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Quick Links</h4>
              <ul className="space-y-2">
                {['Events', 'Venues', 'About Us', 'Contact'].map(link => (
                  <li key={link} className="text-xs font-medium text-text-muted hover:text-primary cursor-pointer">{link}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Newsletter</h4>
              <p className="text-xs text-text-muted">Get updates on upcoming events.</p>
              <div className="flex gap-2">
                <input type="text" placeholder="Email" className="flex-1 bg-surface-soft border border-surface-accent rounded-lg px-3 py-2 text-xs" />
                <button className="px-4 py-2 bg-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-lg">Join</button>
              </div>
            </div>
          </div>
          <div className="max-w-6xl mx-auto mt-20 pt-8 border-t border-surface-accent flex justify-between items-center">
            <p className="text-[10px] text-text-muted">© 2024 Skyline Events. All rights reserved.</p>
            <div className="flex gap-6">
              <span className="text-[10px] text-text-muted hover:text-text-main cursor-pointer">Privacy Policy</span>
              <span className="text-[10px] text-text-muted hover:text-text-main cursor-pointer">Terms of Service</span>
            </div>
          </div>
        </footer>
      </div>
    );
  };

  const renderSettings = () => {
    if (activeSection === 'basics') {
      return (
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Event Name</label>
            <input 
              type="text" 
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Description</label>
            <textarea 
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Date</label>
              <input 
                type="date" 
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
                className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Event Type</label>
              <select 
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value})}
                className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all appearance-none"
              >
                <option>Night Party</option>
                <option>Concert</option>
                <option>Networking Gala</option>
              </select>
            </div>
          </div>
        </div>
      );
    }

    if (activeSection === 'hero') {
      return (
        <div className="space-y-6">
          <div className="p-4 bg-surface-soft border border-surface-accent rounded-xl space-y-4">
            <h4 className="text-xs font-bold text-text-main">Hero Image</h4>
            <div className="aspect-video bg-surface rounded-lg border border-surface-accent flex flex-col items-center justify-center p-4 text-center">
              <ImageIcon className="w-8 h-8 text-text-muted mb-2" />
              <p className="text-[10px] text-text-muted">Click to upload or drag and drop</p>
            </div>
            <button className="w-full py-2 bg-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-lg">Select Image</button>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Overlay Opacity</label>
            <input type="range" className="w-full accent-primary" />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Text Alignment</label>
            <div className="flex gap-2">
              {['Left', 'Center', 'Right'].map(align => (
                <button key={align} className="flex-1 py-2 bg-surface-soft border border-surface-accent rounded-lg text-xs font-bold text-text-muted hover:text-primary hover:border-primary/30 transition-all">{align}</button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeSection === 'announcement') {
      return (
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Announcement Text</label>
            <input 
              type="text" 
              placeholder="Free entry for early birds before 10 PM!"
              className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Link URL</label>
            <input 
              type="text" 
              placeholder="https://..."
              className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Background Color</label>
            <div className="flex gap-2">
              {['#000000', '#ffffff', '#ff3366', '#3366ff'].map(color => (
                <button key={color} className="w-8 h-8 rounded-full border border-surface-accent" style={{ backgroundColor: color }} />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeSection === 'tickets') {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-text-main">Ticket Tiers</h4>
            <button className="text-primary text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
              <Plus className="w-3 h-3" /> Add Tier
            </button>
          </div>
          <div className="space-y-3">
            {formData.tickets.map(ticket => (
              <div key={ticket.id} className="p-4 bg-surface-soft border border-surface-accent rounded-xl flex items-center justify-between group">
                <div>
                  <p className="text-xs font-bold text-text-main">{ticket.type}</p>
                  <p className="text-[10px] text-text-muted">${ticket.price} • {ticket.total} total</p>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="p-1.5 hover:bg-surface-accent rounded-lg text-text-muted"><Settings className="w-3.5 h-3.5" /></button>
                  <button className="p-1.5 hover:bg-red-500/10 rounded-lg text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeSection === 'header') {
      return (
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Sticky Header</label>
            <select className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary appearance-none">
              <option>None</option>
              <option>Always</option>
              <option>On scroll up</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Color Scheme</label>
            <div className="grid grid-cols-2 gap-2">
              {['Light', 'Dark', 'Accent 1', 'Accent 2'].map(scheme => (
                <button key={scheme} className="py-2 bg-surface-soft border border-surface-accent rounded-lg text-xs font-bold text-text-muted hover:text-primary hover:border-primary/30 transition-all">{scheme}</button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Bottom Margin</label>
            <input type="range" className="w-full accent-primary" />
          </div>
        </div>
      );
    }

    if (activeSection === 'template') {
      return (
        <div className="space-y-6">
          <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl">
            <p className="text-xs text-primary font-medium">You are editing the default event template. Changes here will affect how this event is displayed to all users.</p>
          </div>
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-text-main">Page Layout</h4>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Max Width</label>
              <select className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary appearance-none">
                <option>Small (800px)</option>
                <option>Medium (1200px)</option>
                <option>Large (1600px)</option>
                <option>Full Width</option>
              </select>
            </div>
          </div>
        </div>
      );
    }

    if (activeSection === 'collaborators') {
      return (
        <div className="space-y-8">
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-text-main">Team Members</h4>
            <div className="space-y-3">
              {[
                { name: 'Guglielmo S.', role: 'Admin', status: 'Online' },
                { name: 'Marco R.', role: 'Editor', status: 'Offline' },
                { name: 'Sofia L.', role: 'Viewer', status: 'Online' }
              ].map(member => (
                <div key={member.name} className="flex items-center justify-between p-3 bg-surface-soft border border-surface-accent rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[10px] font-bold">
                      {member.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-text-main">{member.name}</p>
                      <p className="text-[10px] text-text-muted">{member.role}</p>
                    </div>
                  </div>
                  <div className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    member.status === 'Online' ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-text-muted"
                  )} />
                </div>
              ))}
            </div>
          </div>
          
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-text-main">Invite Collaborator</h4>
            <div className="space-y-3">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Email Address</label>
                <input type="email" placeholder="colleague@example.com" className="w-full bg-surface-soft border border-surface-accent rounded-xl px-4 py-3 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Role</label>
                <select className="w-full bg-surface-soft border border-surface-accent rounded-xl py-3 px-4 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary appearance-none">
                  <option>Editor</option>
                  <option>Viewer</option>
                  <option>Admin</option>
                </select>
              </div>
              <button className="w-full py-3 bg-primary/10 text-primary text-xs font-bold rounded-xl hover:bg-primary/20 transition-all">
                Send Invitation
              </button>
            </div>
          </div>

          <div className="p-4 bg-surface-soft border border-surface-accent rounded-xl space-y-2">
            <h5 className="text-[10px] font-bold text-text-main uppercase tracking-widest">Project Permissions</h5>
            <p className="text-[10px] text-text-muted leading-relaxed">Collaborators can edit the event template, manage tickets, and view analytics based on their assigned role.</p>
          </div>
        </div>
      );
    }

    return (
      <div className="py-20 text-center">
        <Settings className="w-8 h-8 text-text-muted mx-auto mb-4 opacity-20" />
        <p className="text-xs text-text-muted italic">Settings for {activeSection || 'selected item'} will appear here</p>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      {/* Left Sidebar: Shopify Style Structure */}
      <aside className={cn(
        "bg-surface border-r border-surface-accent flex flex-col z-30 transition-all duration-300 ease-in-out",
        isCollapsed ? "w-16" : "w-72"
      )}>
        <header className={cn(
          "h-14 border-b border-surface-accent flex items-center gap-3",
          isCollapsed ? "px-0 justify-center" : "px-4"
        )}>
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-lg hover:bg-surface-soft text-text-muted transition-colors"
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          {!isCollapsed && (
            <>
              <div className="flex-1">
                <h1 className="text-sm font-bold text-text-main truncate">Event Editor</h1>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => navigate('/dashboard')}
                  className="p-1.5 rounded-lg hover:bg-surface-soft text-text-muted transition-colors"
                  title="Back to Dashboard"
                >
                  <Home className="w-4 h-4" />
                </button>
                <button className="p-1.5 rounded-lg hover:bg-surface-soft text-text-muted transition-colors">
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar py-4">
          {sections.map((section) => (
            <div key={section.id} className="mb-4">
              {!isCollapsed ? (
                <div className="flex items-center group pr-2">
                  <button 
                    onClick={() => {
                      const newSections = [...sections];
                      const s = newSections.find(sec => sec.id === section.id);
                      if (s) s.expanded = !s.expanded;
                      setSections(newSections);
                    }}
                    className="p-2 text-text-muted hover:text-text-main transition-colors"
                  >
                    <ChevronDown className={cn("w-3 h-3 transition-transform", !section.expanded && "-rotate-90")} />
                  </button>
                  <button 
                    onClick={() => setActiveSection(section.id)}
                    className={cn(
                      "flex-1 flex items-center gap-2 py-2 text-[10px] font-black uppercase tracking-widest transition-colors text-left",
                      activeSection === section.id ? "text-primary" : "text-text-muted hover:text-text-main"
                    )}
                  >
                    {section.label}
                    <div className="flex-1 h-px bg-surface-accent ml-2 opacity-30" />
                  </button>
                </div>
              ) : (
                <div className="h-px bg-surface-accent mx-4 my-4 opacity-30" />
              )}
              
              <AnimatePresence initial={false}>
                {(section.expanded || isCollapsed) && (
                  <motion.div 
                    initial={!isCollapsed ? { height: 0, opacity: 0 } : false}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className={cn("py-1 space-y-0.5", isCollapsed ? "px-2" : "px-2")}>
                      {section.items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveSection(item.id);
                            const stepIndex = steps.findIndex(s => s.id === item.id);
                            if (stepIndex !== -1) setCurrentStep(stepIndex);
                          }}
                          className={cn(
                            "w-full flex items-center rounded-lg text-xs font-medium transition-all group",
                            isCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2",
                            activeSection === item.id 
                              ? "bg-primary/10 text-primary" 
                              : "text-text-main hover:bg-surface-soft"
                          )}
                          title={isCollapsed ? item.label : undefined}
                        >
                          {!isCollapsed && <GripVertical className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />}
                          <item.icon className={cn("shrink-0", isCollapsed ? "w-5 h-5" : "w-4 h-4")} />
                          {!isCollapsed && (
                            <>
                              <span className="flex-1 text-left truncate">{item.label}</span>
                              <Eye className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                            </>
                          )}
                        </button>
                      ))}
                      {section.type === 'user' && (
                        <button 
                          onClick={() => setShowSectionPicker(true)}
                          className={cn(
                            "w-full flex items-center rounded-lg text-xs font-bold text-primary hover:bg-primary/5 transition-all mt-2",
                            isCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2"
                          )}
                          title={isCollapsed ? "Add Section" : undefined}
                        >
                          <Plus className={cn(isCollapsed ? "w-5 h-5" : "w-4 h-4")} />
                          {!isCollapsed && "Add Section"}
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        <div className={cn("p-4 border-t border-surface-accent", isCollapsed && "px-2")}>
          <button 
            onClick={() => setActiveSection('collaborators')}
            className={cn(
              "w-full border rounded-xl text-xs font-bold transition-all flex items-center justify-center",
              isCollapsed ? "p-2.5" : "py-2.5 gap-2",
              activeSection === 'collaborators' 
                ? "bg-primary/10 border-primary/30 text-primary" 
                : "bg-surface-soft border-surface-accent text-text-main hover:bg-surface-accent"
            )}
            title={isCollapsed ? "Collaboratori" : undefined}
          >
            <Users className={cn(isCollapsed ? "w-5 h-5" : "w-4 h-4")} />
            {!isCollapsed && "Collaboratori"}
          </button>
        </div>
      </aside>

      {/* Main Preview Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-surface-soft relative">
        <header className="h-14 bg-surface border-b border-surface-accent flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4">
            <div className="flex items-center bg-surface-soft rounded-lg p-1 border border-surface-accent">
              <button 
                onClick={() => setViewMode('desktop')}
                className={cn("p-1.5 rounded-md transition-all", viewMode === 'desktop' ? "bg-surface text-primary shadow-sm" : "text-text-muted hover:text-text-main")}
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setViewMode('mobile')}
                className={cn("p-1.5 rounded-md transition-all", viewMode === 'mobile' ? "bg-surface text-primary shadow-sm" : "text-text-muted hover:text-text-main")}
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>
            <div className="h-4 w-px bg-surface-accent" />
            <div className="flex items-center gap-1">
              <button 
                onClick={undo}
                disabled={historyIndex <= 0}
                className={cn(
                  "p-1.5 transition-colors",
                  historyIndex <= 0 ? "text-text-muted/30 cursor-not-allowed" : "text-text-muted hover:text-text-main"
                )}
                title="Undo"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button 
                onClick={redo}
                disabled={historyIndex >= history.length - 1}
                className={cn(
                  "p-1.5 transition-colors",
                  historyIndex >= history.length - 1 ? "text-text-muted/30 cursor-not-allowed" : "text-text-muted hover:text-text-main"
                )}
                title="Redo"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isEditMode && formData.title && (
              <span className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-secondary/10 border border-secondary/20 text-[10px] font-bold text-secondary uppercase tracking-widest">
                Editing: {formData.title}
              </span>
            )}
            {publishError && (
              <span className="text-[10px] text-red-400 font-bold">{publishError}</span>
            )}
            <button
              onClick={() => navigate('/agenda')}
              className="px-4 py-2 text-xs font-bold text-text-muted hover:text-text-main transition-colors"
            >
              Discard
            </button>
            <button
              onClick={() => setShowSaveModal(true)}
              className="px-6 py-2 border border-surface-accent text-xs font-bold text-text-muted rounded-xl hover:bg-surface-soft transition-all active:scale-95"
            >
              Save Draft
            </button>
            <button
              onClick={handlePublish}
              disabled={publishing || !formData.title.trim() || loadingEvent}
              className="px-6 py-2 bg-primary text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all active:scale-95 disabled:opacity-40 flex items-center gap-2"
            >
              {publishing ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
              {publishedId
                ? (isEditMode ? '✓ Saved' : '✓ Published')
                : publishing
                  ? (isEditMode ? 'Saving…' : 'Publishing…')
                  : (isEditMode ? 'Save Changes' : 'Publish')
              }
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden p-8 flex justify-center">
          {loadingEvent ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : loadError ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
              <ShieldAlert className="w-12 h-12 text-red-400 opacity-60" />
              <p className="text-sm font-bold text-text-main">Impossibile caricare l'evento</p>
              <p className="text-xs text-text-muted max-w-xs">{loadError}</p>
              <button
                onClick={() => navigate('/agenda')}
                className="mt-2 px-6 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:opacity-90 transition-all active:scale-95"
              >
                Torna all'Agenda
              </button>
            </div>
          ) : (
          <div className={cn(
            "bg-surface shadow-2xl transition-all duration-500 overflow-y-auto custom-scrollbar",
            viewMode === 'desktop' ? "w-full max-w-5xl rounded-t-2xl" : "w-[375px] rounded-[3rem] border-[8px] border-black"
          )}>
            <AnimatePresence mode="wait">
              <motion.div
                key={viewMode}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {renderPreview()}
              </motion.div>
            </AnimatePresence>
          </div>
          )}
        </div>

        {/* Section Picker Overlay */}
        <AnimatePresence>
          {showSectionPicker && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowSectionPicker(false)}
                className="absolute inset-0 bg-black/20 backdrop-blur-sm z-40"
              />
              <motion.div 
                initial={{ x: -300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -300, opacity: 0 }}
                className="absolute left-0 top-0 bottom-0 w-80 bg-surface border-r border-surface-accent z-50 flex flex-col shadow-2xl"
              >
                <header className="p-4 border-b border-surface-accent flex items-center justify-between">
                  <h3 className="text-sm font-bold text-text-main">Add Section</h3>
                  <button onClick={() => setShowSectionPicker(false)} className="p-1.5 hover:bg-surface-soft rounded-lg text-text-muted">
                    <X className="w-4 h-4" />
                  </button>
                </header>
                <div className="p-4 border-b border-surface-accent">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                    <input 
                      type="text" 
                      placeholder="Search sections..." 
                      className="w-full bg-surface-soft border border-surface-accent rounded-lg py-2 pl-10 pr-4 text-xs text-text-main focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
                  {contentTypes.map((group) => (
                    <div key={group.group}>
                      <button className="w-full flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-text-muted mb-3">
                        {group.group}
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      <div className="space-y-1">
                        {group.items.map((item) => (
                          <button 
                            key={item.id}
                            onClick={() => {
                              // Logic to add section
                              const newSections = [...sections];
                              const templateSection = newSections.find(s => s.id === 'template');
                              if (templateSection) {
                                templateSection.items.push({
                                  id: `${item.id}-${Date.now()}`,
                                  label: item.label,
                                  icon: item.icon
                                });
                                setSections(newSections);
                              }
                              setShowSectionPicker(false);
                            }}
                            className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-surface-soft transition-all group text-left"
                          >
                            <div className="w-8 h-8 rounded-lg bg-surface-soft border border-surface-accent flex items-center justify-center text-text-muted group-hover:text-primary group-hover:border-primary/30 transition-all">
                              <item.icon className="w-4 h-4" />
                            </div>
                            <span className="text-xs font-medium text-text-main">{item.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Right Sidebar: Settings */}
      <aside className="w-80 bg-surface border-l border-surface-accent flex flex-col z-30">
        <header className="h-14 border-b border-surface-accent flex items-center px-4 gap-2">
          {activeSection && (
            <button 
              onClick={() => setActiveSection(null)}
              className="p-1.5 rounded-lg hover:bg-surface-soft text-text-muted transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <h3 className="text-sm font-bold text-text-main truncate">
            {activeSection === 'basics' ? 'Event Basics' : 
             activeSection === 'hero' ? 'Hero Banner' : 
             activeSection === 'media' ? 'Gallery' : 
             activeSection === 'time' ? 'Schedule' : 
             activeSection === 'tables' ? 'Floor Plan' : 
             activeSection === 'tickets' ? 'Tickets' : 
             activeSection === 'announcement' ? 'Announcement Bar' :
             activeSection === 'nav' ? 'Navigation' :
             activeSection === 'footer-main' ? 'Footer' :
             activeSection === 'header' ? 'Header Settings' :
             activeSection === 'template' ? 'Template Settings' :
             activeSection === 'footer' ? 'Footer Settings' :
             activeSection === 'collaborators' ? 'Collaboratori' :
             'Settings'}
          </h3>
        </header>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
          {renderSettings()}
        </div>

        <div className="p-6 border-t border-surface-accent bg-surface-soft/50">
          <button 
            onClick={() => setShowSaveModal(true)}
            className="w-full py-3 bg-primary text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
          >
            Save Changes
          </button>
        </div>
      </aside>

      {/* Save Template Modal */}
      <AnimatePresence>
        {showSaveModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSaveModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-surface border border-surface-accent rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                  <Save className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-text-main mb-2">Save as Template</h3>
                <p className="text-sm text-text-muted mb-8">Give this layout a name to use it as a predefined preset for future events.</p>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Template Name</label>
                    <input 
                      type="text" 
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                      placeholder="e.g., Summer Night Party Layout" 
                      className="w-full bg-surface-soft border border-surface-accent rounded-xl px-4 py-3 text-sm text-text-main focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  {savedTemplates.length > 0 && (
                    <div className="space-y-3">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Existing Presets</label>
                      <div className="grid grid-cols-1 gap-2">
                        {savedTemplates.map((t, i) => (
                          <button 
                            key={i}
                            onClick={() => loadTemplate(t)}
                            className="flex items-center justify-between p-3 bg-surface-soft border border-surface-accent rounded-xl hover:border-primary/30 transition-all group text-left"
                          >
                            <span className="text-xs font-medium text-text-main">{t.name}</span>
                            <Plus className="w-3 h-3 text-text-muted group-hover:text-primary transition-colors" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 bg-surface-soft/50 border-t border-surface-accent flex items-center gap-3">
                <button 
                  onClick={() => setShowSaveModal(false)}
                  className="flex-1 py-3 text-xs font-bold text-text-muted hover:text-text-main transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveTemplate}
                  disabled={!templateName.trim()}
                  className="flex-1 py-3 bg-primary text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-30"
                >
                  Save Preset
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
