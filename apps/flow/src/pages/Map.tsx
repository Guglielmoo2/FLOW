// =============================================================
// Map — FLOW's immersive discovery surface.
// Cinematic dark globe + live venue markers + premium detail sheet.
// =============================================================
import React, { useMemo, useRef, useState } from 'react';

import { MapCanvas, type MapCanvasHandle } from '../components/map/MapCanvas';
import { MapControls } from '../components/map/MapControls';
import { MapTopBar } from '../components/map/MapTopBar';
import { HotspotsRail } from '../components/map/HotspotsRail';
import { VenueSheet } from '../components/map/VenueSheet';

import { useVenuesInBounds } from '../lib/map/useVenuesInBounds';
import type { Venue } from '@shared/domain/types';
import type { MapBounds } from '@shared/domain/contracts';

import '../components/map/marker.css';

export const Map: React.FC = () => {
  const canvasRef = useRef<MapCanvasHandle>(null);

  const [bounds,   setBounds]   = useState<MapBounds | null>(null);
  const [selected, setSelected] = useState<Venue | null>(null);
  const [search,   setSearch]   = useState('');
  const [bearing,  setBearing]  = useState(0);
  const [locating, setLocating] = useState(false);

  const { venues } = useVenuesInBounds(bounds);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return venues;
    return venues.filter((v) =>
      v.name.toLowerCase().includes(q) ||
      (v.address  ?? '').toLowerCase().includes(q) ||
      (v.category ?? '').toLowerCase().includes(q) ||
      (v.city     ?? '').toLowerCase().includes(q),
    );
  }, [venues, search]);

  const city = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of venues) if (v.city) counts.set(v.city, (counts.get(v.city) ?? 0) + 1);
    let best = 'Milano'; let bestN = 0;
    counts.forEach((n, c) => { if (n > bestN) { best = c; bestN = n; } });
    return best;
  }, [venues]);

  const pickVenue = (v: Venue) => {
    setSelected(v);
    if (v.lat != null && v.lng != null) canvasRef.current?.flyTo([v.lng, v.lat]);
  };

  const handleLocate = async () => {
    setLocating(true);
    await canvasRef.current?.locate();
    setLocating(false);
  };

  return (
    <div className="fixed inset-0 bg-[#050510] overflow-hidden">
      <MapCanvas
        ref={canvasRef}
        venues={filtered}
        selectedId={selected?.id ?? null}
        onSelect={pickVenue}
        onBoundsChange={setBounds}
        onBearingChange={setBearing}
      />

      {/* Vignette — deepens the edge darkness for cinematic focus */}
      <div className="pointer-events-none absolute inset-0 z-[100]"
           style={{ boxShadow: 'inset 0 0 160px 40px rgba(2,2,12,0.6)' }} />

      <MapTopBar
        search={search}
        onSearchChange={setSearch}
        venueCount={filtered.length}
        city={city}
      />

      <MapControls
        bearing={bearing}
        locating={locating}
        onZoomIn={()        => canvasRef.current?.zoomIn()}
        onZoomOut={()       => canvasRef.current?.zoomOut()}
        onResetBearing={()  => canvasRef.current?.resetBearing()}
        onToggleGlobe={()   => canvasRef.current?.toggleGlobe()}
        onLocate={handleLocate}
      />

      {!selected && <HotspotsRail onPick={pickVenue} />}

      <VenueSheet venue={selected} onClose={() => setSelected(null)} />
    </div>
  );
};
