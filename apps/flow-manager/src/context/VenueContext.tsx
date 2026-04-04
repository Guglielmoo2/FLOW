import React, { createContext, useContext, useState, useEffect } from 'react';
import { Venue } from '../types';

interface VenueContextType {
  selectedVenue: Venue | null;
  setSelectedVenue: (venue: Venue | null) => void;
}

const VenueContext = createContext<VenueContextType | undefined>(undefined);

export const VenueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedVenue, setSelectedVenueState] = useState<Venue | null>(() => {
    const saved = localStorage.getItem('selectedVenue');
    return saved ? JSON.parse(saved) : null;
  });

  const setSelectedVenue = (venue: Venue | null) => {
    setSelectedVenueState(venue);
    if (venue) {
      localStorage.setItem('selectedVenue', JSON.stringify(venue));
    } else {
      localStorage.removeItem('selectedVenue');
    }
  };

  return (
    <VenueContext.Provider value={{ selectedVenue, setSelectedVenue }}>
      {children}
    </VenueContext.Provider>
  );
};

export const useVenue = () => {
  const context = useContext(VenueContext);
  if (context === undefined) {
    throw new Error('useVenue must be used within a VenueProvider');
  }
  return context;
};
