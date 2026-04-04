import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, TrendingUp, MapPin, ArrowRight, PlusCircle } from 'lucide-react';
import { TopBar } from '../components/TopBar';
import { Venue } from '../types';
import { motion } from 'motion/react';
import { useVenue } from '../context/VenueContext';

const venues: Venue[] = [
  {
    id: '1',
    name: 'Opus Club',
    location: 'Downtown, 5th Ave',
    status: 'active',
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&q=80&w=1000',
  },
  {
    id: '2',
    name: 'Skyline Terrace',
    location: 'Rooftop, Central Park',
    status: 'active',
    image: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80&w=1000',
  },
  {
    id: '3',
    name: 'The Underground Club',
    location: 'SOHO District',
    status: 'maintenance',
    image: 'https://images.unsplash.com/photo-1514525253361-bee8718a340b?auto=format&fit=crop&q=80&w=1000',
  },
  {
    id: '4',
    name: 'Garden Pavilion',
    location: 'East Side Gardens',
    status: 'active',
    image: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&q=80&w=1000',
  },
];

export const VenueSelection: React.FC = () => {
  const navigate = useNavigate();
  const { setSelectedVenue } = useVenue();

  const handleVenueSelect = (venue: Venue) => {
    setSelectedVenue(venue);
    navigate('/dashboard');
  };

  return (
    <div className="flex-1 min-h-screen bg-surface">
      <TopBar title="Venue Selection" subtitle="Select a venue to manage operations and insights" />
      
      <main className="p-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {venues.map((venue, index) => (
            <motion.div
              key={venue.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => handleVenueSelect(venue)}
              className="group cursor-pointer relative overflow-hidden rounded-2xl glass border border-surface-accent hover:border-primary/30 transition-all duration-500"
            >
              <div className="h-48 overflow-hidden relative">
                <img 
                  src={venue.image} 
                  alt={venue.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent opacity-60"></div>
                <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-surface-accent text-[10px] font-bold uppercase tracking-widest text-white">
                  {venue.status}
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-text-main group-hover:text-primary transition-colors">{venue.name}</h3>
                    <div className="flex items-center gap-1 text-text-muted text-sm mt-1">
                      <MapPin className="w-3 h-3" />
                      {venue.location}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-surface-soft flex items-center justify-center group-hover:bg-primary/20 transition-all">
                    <ArrowRight className="w-5 h-5 text-text-muted group-hover:text-primary" />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {/* Add New Venue Placeholder */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: venues.length * 0.1 }}
            className="group cursor-pointer border-2 border-dashed border-surface-accent rounded-2xl flex flex-col items-center justify-center p-8 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300"
          >
            <div className="w-16 h-16 rounded-full bg-surface-soft flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-all">
              <PlusCircle className="w-8 h-8 text-text-muted group-hover:text-primary" />
            </div>
            <h3 className="text-lg font-bold text-text-muted group-hover:text-text-main transition-colors">Add New Venue</h3>
            <p className="text-sm text-text-muted/60 text-center mt-2">Expand your portfolio and manage more locations</p>
          </motion.div>
        </div>
      </main>
    </div>
  );
};
