// =============================================================
// MapCanvas — MapLibre GL wrapper, cinematic defaults, custom markers.
// =============================================================
import { useCallback, useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import maplibregl, { type LngLatLike, type Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import type { Venue } from '@shared/domain/types';
import type { MapBounds } from '@shared/domain/contracts';

import {
  DEFAULT_CENTER, DEFAULT_ZOOM, DEFAULT_PITCH, DEFAULT_BEARING,
  FOCUS_ZOOM, FOCUS_PITCH, FOCUS_BEARING,
  GLOBE_ZOOM_THRESHOLD, FOG, getMapStyleUrl,
} from '../../lib/map/config';

import { VenueMarker } from './VenueMarker';

export interface MapCanvasHandle {
  flyTo: (coords: [number, number], zoom?: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetBearing: () => void;
  toggleGlobe: () => void;
  locate: () => Promise<[number, number] | null>;
}

interface Props {
  venues: Venue[];
  selectedId: string | null;
  onSelect: (venue: Venue) => void;
  onBoundsChange: (b: MapBounds) => void;
  onBearingChange?: (bearing: number) => void;
}

export const MapCanvas = forwardRef<MapCanvasHandle, Props>(function MapCanvas(
  { venues, selectedId, onSelect, onBoundsChange, onBearingChange },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<MapLibreMap | null>(null);
  const markersRef   = useRef<Map<string, maplibregl.Marker>>(new Map());
  const onSelectRef  = useRef(onSelect);
  onSelectRef.current = onSelect;

  // ---- init map ----
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: getMapStyleUrl(),
      center: DEFAULT_CENTER,
      zoom:    DEFAULT_ZOOM,
      pitch:   DEFAULT_PITCH,
      bearing: DEFAULT_BEARING,
      attributionControl: false,
      dragRotate: true,
      pitchWithRotate: true,
      fadeDuration: 240,
    });
    mapRef.current = map;

    map.on('load', () => {
      if (map.getZoom() < GLOBE_ZOOM_THRESHOLD) {
        try { map.setProjection({ type: 'globe' }); } catch { /* older maplibre */ }
      }
      // Sky layer — closest analog to Mapbox fog in MapLibre.
      try {
        (map as unknown as { setSky?: (spec: Record<string, unknown>) => void }).setSky?.({
          'sky-color':         FOG['high-color'],
          'horizon-color':     FOG.color,
          'fog-color':         FOG.color,
          'sky-horizon-blend': FOG['horizon-blend'],
        });
      } catch { /* style-dependent */ }
      emitBounds();
    });

    const emitBounds = () => {
      const b = map.getBounds();
      onBoundsChange({
        south: b.getSouth(), west: b.getWest(),
        north: b.getNorth(), east: b.getEast(),
      });
    };

    map.on('moveend', () => {
      emitBounds();
      onBearingChange?.(map.getBearing());
    });

    map.on('zoom', () => {
      const z = map.getZoom();
      // Auto-switch to globe at low zoom, mercator past threshold.
      try {
        map.setProjection({ type: z < GLOBE_ZOOM_THRESHOLD ? 'globe' : 'mercator' });
      } catch { /* noop */ }
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- sync markers ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const next = new Map<string, maplibregl.Marker>();
    const seen = new Set<string>();

    for (const v of venues) {
      if (v.lat == null || v.lng == null) continue;
      seen.add(v.id);
      const existing = markersRef.current.get(v.id);

      if (existing) {
        // Update state via data attribute → CSS drives the visual
        existing.getElement().dataset.selected = String(v.id === selectedId);
        existing.getElement().dataset.featured = String(!!v.featured);
        next.set(v.id, existing);
      } else {
        const el = document.createElement('div');
        el.dataset.selected = String(v.id === selectedId);
        el.dataset.featured = String(!!v.featured);
        VenueMarker.render(el, v);
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectRef.current(v);
        });
        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([v.lng, v.lat] as LngLatLike)
          .addTo(map);
        next.set(v.id, marker);
      }
    }

    // Remove markers that are no longer in the viewport set
    markersRef.current.forEach((marker, id) => {
      if (!seen.has(id)) marker.remove();
    });
    markersRef.current = next;
  }, [venues, selectedId]);

  // ---- imperative handle ----
  const flyTo = useCallback((coords: [number, number], zoom = FOCUS_ZOOM) => {
    mapRef.current?.flyTo({
      center: coords,
      zoom,
      pitch:   FOCUS_PITCH,
      bearing: FOCUS_BEARING,
      duration: 1400,
      essential: true,
      curve: 1.42,
    });
  }, []);

  useImperativeHandle(ref, (): MapCanvasHandle => ({
    flyTo,
    zoomIn:  () => mapRef.current?.zoomIn({ duration: 300 }),
    zoomOut: () => mapRef.current?.zoomOut({ duration: 300 }),
    resetBearing: () => mapRef.current?.easeTo({ bearing: 0, pitch: DEFAULT_PITCH, duration: 600 }),
    toggleGlobe: () => {
      const m = mapRef.current; if (!m) return;
      const proj = (m as unknown as { getProjection?: () => { type: string } }).getProjection?.();
      const next = proj?.type === 'globe' ? 'mercator' : 'globe';
      try { m.setProjection({ type: next }); } catch { /* noop */ }
    },
    locate: () => new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.longitude, pos.coords.latitude];
          flyTo(coords, 14);
          resolve(coords);
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 8000 },
      );
    }),
  }), [flyTo]);

  return (
    <>
      <div ref={containerRef} className="absolute inset-0 z-0" />
      {/* Map polish — hide native UI, soften tile rendering. */}
      <style>{`
        .maplibregl-ctrl-attrib,
        .maplibregl-ctrl-logo { display: none !important; }
        .maplibregl-canvas { outline: none !important; }
        .maplibregl-map {
          background: radial-gradient(ellipse at center, #0b0b20 0%, #040410 100%);
        }
      `}</style>
    </>
  );
});
