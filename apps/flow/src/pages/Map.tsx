import React, { useState, useEffect } from 'react';
import { Search, Plus, Minus, Navigation, ChevronRight, MapPin, Star, Loader2 } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { venueService } from '@shared/data/venues';
import type { Venue } from '@shared/domain/types';

// Fix default Leaflet icon
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
L.Marker.prototype.options.icon = L.icon({ iconUrl, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });

// Custom pulsing pin for venues
const venueIcon = L.divIcon({
  className: '',
  html: `<div class="relative flex items-center justify-center">
    <div class="absolute w-10 h-10 bg-[#cc97ff]/30 rounded-full animate-ping"></div>
    <div class="relative w-8 h-8 bg-[#cc97ff] rounded-full shadow-[0_0_20px_rgba(204,151,255,0.8)] border-2 border-white flex items-center justify-center">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="none"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3" fill="#47007c"/></svg>
    </div>
  </div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

function MapController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => { map.setView(center, zoom, { animate: true }); }, [center, zoom, map]);
  return null;
}

export const Map: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [center, setCenter] = useState<[number, number]>([45.4654, 9.1859]);
  const [zoom, setZoom] = useState(13);
  const [selected, setSelected] = useState<Venue | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    venueService.list()
      .then((all) => {
        const withCoords = all.filter((v) => v.lat != null && v.lng != null);
        setVenues(withCoords);
        if (withCoords.length > 0) {
          setCenter([withCoords[0].lat!, withCoords[0].lng!]);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = venues.filter((v) =>
    !search.trim() ||
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    (v.address ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const handleLocate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter([pos.coords.latitude, pos.coords.longitude]);
        setZoom(15);
        setLocating(false);
      },
      () => setLocating(false)
    );
  };

  return (
    <div className="h-screen w-full bg-background overflow-hidden relative">
      {/* Map */}
      <div className="absolute inset-0 z-0">
        {!loading && (
          <MapContainer
            center={center}
            zoom={zoom}
            zoomControl={false}
            className="h-full w-full"
            style={{ background: '#0d0d19' }}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; OpenStreetMap contributors &copy; CARTO'
            />
            <MapController center={center} zoom={zoom} />
            {filtered.map((venue) => (
              <Marker
                key={venue.id}
                position={[venue.lat!, venue.lng!]}
                icon={venueIcon}
                eventHandlers={{ click: () => { setSelected(venue); setCenter([venue.lat!, venue.lng!]); } }}
              />
            ))}
          </MapContainer>
        )}
        {loading && (
          <div className="h-full w-full flex items-center justify-center bg-background">
            <Loader2 size={32} className="text-primary animate-spin" />
          </div>
        )}
      </div>

      {/* Leaflet overrides */}
      <style>{`
        .leaflet-container { filter: brightness(0.85) contrast(1.1); }
        .leaflet-control-attribution { display: none; }
      `}</style>

      {/* Top search bar */}
      <div className="absolute top-0 left-0 right-0 z-[1000] px-5 pt-[calc(1.2rem+env(safe-area-inset-top,0px))]">
        <div className="flex items-center gap-3">
          <div className="flex-1 flex items-center gap-3 bg-surface-container-high/80 backdrop-blur-xl rounded-2xl px-4 h-12 border border-white/10 shadow-xl">
            <Search size={16} className="text-on-surface-variant flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca venue, zona..."
              className="flex-1 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-on-surface-variant hover:text-on-surface transition-colors">
                ✕
              </button>
            )}
          </div>
        </div>
        {/* Venue count pill */}
        <div className="mt-3 flex gap-2">
          <span className="px-3 py-1.5 rounded-full bg-primary/20 border border-primary/30 text-primary text-[10px] font-bold uppercase tracking-widest backdrop-blur-xl">
            {filtered.length} {filtered.length === 1 ? 'venue' : 'venues'}
          </span>
          <span className="px-3 py-1.5 rounded-full bg-surface-container-high/70 border border-white/10 text-on-surface-variant text-[10px] font-bold uppercase tracking-widest backdrop-blur-xl">
            Milano
          </span>
        </div>
      </div>

      {/* Zoom + locate controls */}
      <div className="absolute right-5 top-1/2 -translate-y-1/2 z-[1000] flex flex-col gap-3">
        <button
          onClick={() => setZoom((z) => Math.min(z + 1, 18))}
          className="w-11 h-11 bg-surface-container-high/80 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/10 text-on-surface active:scale-90 transition-transform shadow-lg"
        >
          <Plus size={18} />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(z - 1, 3))}
          className="w-11 h-11 bg-surface-container-high/80 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/10 text-on-surface active:scale-90 transition-transform shadow-lg"
        >
          <Minus size={18} />
        </button>
        <div className="h-px bg-white/10 mx-1" />
        <button
          onClick={handleLocate}
          disabled={locating}
          className="w-11 h-11 bg-primary rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(204,151,255,0.5)] active:scale-90 transition-transform disabled:opacity-60"
        >
          {locating
            ? <Loader2 size={16} className="text-on-primary animate-spin" />
            : <Navigation size={16} className="text-on-primary" fill="currentColor" />}
        </button>
      </div>

      {/* Venue list — horizontal scroll at bottom when no selection */}
      {!selected && filtered.length > 0 && (
        <div className="absolute bottom-[calc(7rem+env(safe-area-inset-bottom,0px))] left-0 right-0 z-[1000]">
          <div className="flex gap-3 overflow-x-auto no-scrollbar px-5 pb-1">
            {filtered.map((venue) => (
              <button
                key={venue.id}
                onClick={() => { setSelected(venue); setCenter([venue.lat!, venue.lng!]); setZoom(15); }}
                className="flex-none flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface-container-high/90 backdrop-blur-xl border border-white/10 shadow-xl active:scale-95 transition-transform text-left"
              >
                {venue.imageUrl ? (
                  <img src={venue.imageUrl} alt="" className="w-10 h-10 rounded-xl object-cover flex-shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex-shrink-0 flex items-center justify-center">
                    <MapPin size={16} className="text-primary" />
                  </div>
                )}
                <div>
                  <p className="text-sm font-bold text-on-surface">{venue.name}</p>
                  <p className="text-[10px] text-on-surface-variant">{venue.address ?? 'Milano'}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selected venue card */}
      {selected && (
        <div className="absolute bottom-[calc(7rem+env(safe-area-inset-bottom,0px))] left-5 right-5 z-[1000]">
          <div className="bg-surface-container-high/95 backdrop-blur-3xl rounded-[28px] p-4 border border-primary/30 shadow-2xl flex items-center gap-4">
            {selected.imageUrl ? (
              <img src={selected.imageUrl} alt="" className="w-16 h-16 rounded-2xl object-cover flex-shrink-0" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-primary/20 flex-shrink-0 flex items-center justify-center">
                <MapPin size={24} className="text-primary" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h4 className="font-headline font-bold text-on-surface truncate">{selected.name}</h4>
              <p className="text-xs text-on-surface-variant">{selected.address ?? 'Milano'}</p>
              <div className="flex items-center gap-2 mt-1">
                <Star size={11} fill="currentColor" className="text-primary" />
                <span className="text-[10px] font-bold text-primary">Aperto ora</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => navigate(`/?venue=${selected.id}`)}
                className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
              >
                <ChevronRight size={18} className="text-on-primary" />
              </button>
              <button
                onClick={() => setSelected(null)}
                className="w-10 h-10 bg-surface-container-highest rounded-full flex items-center justify-center border border-white/10 active:scale-90 transition-transform text-on-surface-variant text-xs font-bold"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
