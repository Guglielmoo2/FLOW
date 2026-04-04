import React from 'react';
import { 
  Verified, 
  Image as ImageIcon,
  ChevronRight,
  Star,
  MapPin,
  Music,
  Wine,
  Utensils
} from 'lucide-react';
import { useVenue } from '../context/VenueContext';
import { motion } from 'motion/react';

const stats = [
  { label: 'Followers', value: '12.4K', color: 'text-primary' },
  { label: 'Events', value: '158', color: 'text-text-main' },
  { label: 'Rating', value: '4.9', color: 'text-secondary', isRating: true },
];

const highlights = [
  { label: 'VIP', icon: Star, color: 'border-secondary-container' },
  { label: 'ROOFTOP', icon: MapPin, color: 'border-primary-container' },
  { label: 'LOUNGE', icon: Wine, color: 'border-surface-accent' },
  { label: 'DINING', icon: Utensils, color: 'border-surface-accent' },
  { label: 'MUSIC', icon: Music, color: 'border-surface-accent' },
];

const memories = [
  {
    title: 'Neon Solstice Festival',
    date: 'Oct 24, 2023',
    tag: 'SOLD OUT',
    tagColor: 'bg-primary/20 text-primary',
    image: 'https://picsum.photos/seed/neon/800/1000'
  },
  {
    title: 'Velvet Midnight Gala',
    date: 'Oct 18, 2023',
    tag: 'VIP ONLY',
    tagColor: 'bg-secondary/20 text-secondary',
    image: 'https://picsum.photos/seed/velvet/800/1000'
  },
  {
    title: 'Azure Sunset Sessions',
    date: 'Sep 30, 2023',
    tag: null,
    image: 'https://picsum.photos/seed/sunset/800/1000'
  },
  {
    title: 'Underground Echoes',
    date: 'Sep 12, 2023',
    tag: null,
    image: 'https://picsum.photos/seed/underground/800/1000'
  }
];

export const Profile: React.FC = () => {
  const { selectedVenue } = useVenue();

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-12">
      {/* Header Profile Section */}
      <section className="flex flex-col items-center">
        <div className="relative group">
          <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-surface-accent shadow-2xl shadow-primary/20">
            <img 
              className="w-full h-full object-cover" 
              src={selectedVenue?.image || "https://picsum.photos/seed/venue/400/400"} 
              alt="Venue profile"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute -bottom-2 -right-2 bg-primary text-white p-2 rounded-full shadow-lg border-4 border-surface">
            <Verified className="w-4 h-4" fill="currentColor" />
          </div>
        </div>
        <h1 className="mt-6 text-4xl font-black tracking-tighter text-text-main">{selectedVenue?.name || 'Venue Name'}</h1>
        <p className="text-text-muted font-bold text-xs tracking-[0.2em] uppercase mt-2">Premium Venue Manager</p>
      </section>

      {/* Stats Bento Card */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat, idx) => (
          <motion.div 
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="glass p-6 rounded-2xl border border-surface-accent text-center hover:border-primary/30 transition-colors"
          >
            <span className="text-text-muted text-[10px] font-black uppercase tracking-widest block mb-1">{stat.label}</span>
            {stat.isRating ? (
              <div className="flex items-center justify-center gap-1.5">
                <span className={stat.color + " text-3xl font-black tracking-tighter"}>{stat.value}</span>
                <Star className="w-5 h-5 text-secondary fill-secondary" />
              </div>
            ) : (
              <span className={stat.color + " text-3xl font-black tracking-tighter"}>{stat.value}</span>
            )}
          </motion.div>
        ))}
      </section>

      {/* Highlights Row */}
      <section>
        <h2 className="text-text-muted text-[10px] font-black uppercase tracking-widest mb-6">Flow Memories</h2>
        <div className="flex gap-6 overflow-x-auto no-scrollbar pb-4">
          {highlights.map((h, idx) => (
            <motion.div 
              key={h.label}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              className="flex-shrink-0 flex flex-col items-center gap-3 group cursor-pointer"
            >
              <div className={`w-20 h-20 rounded-full border-2 ${h.color} p-1 group-hover:scale-110 transition-transform`}>
                <div className="w-full h-full rounded-full overflow-hidden bg-surface-soft flex items-center justify-center">
                  <h.icon className="w-8 h-8 text-text-muted/40 group-hover:text-primary transition-colors" />
                </div>
              </div>
              <span className="text-[10px] font-black text-text-muted group-hover:text-text-main transition-colors tracking-widest uppercase">{h.label}</span>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Event Memories Grid */}
      <section className="pb-12">
        <div className="flex justify-between items-end mb-8">
          <h2 className="text-3xl font-black tracking-tighter text-text-main">Event Memories</h2>
          <button className="text-primary font-bold text-sm tracking-tight hover:text-primary/80 flex items-center gap-1 transition-colors">
            View Archive <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {memories.map((memory, idx) => (
            <motion.div 
              key={memory.title}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + idx * 0.1 }}
              className="group relative aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl cursor-pointer"
            >
              <img 
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                src={memory.image} 
                alt={memory.title}
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
              <div className="absolute bottom-0 p-6 w-full">
                {memory.tag && (
                  <div className="flex gap-2 mb-3">
                    <span className={`px-3 py-1 rounded-full ${memory.tagColor} text-[10px] font-black tracking-widest uppercase`}>
                      {memory.tag}
                    </span>
                  </div>
                )}
                <h3 className="text-white font-bold text-xl leading-tight group-hover:text-primary transition-colors">{memory.title}</h3>
                <p className="text-white/70 text-xs font-medium mt-1 uppercase tracking-widest">{memory.date}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};
