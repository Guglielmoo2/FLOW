/// <reference types="vite/client" />
// =============================================================
// FLOW Map — style + camera configuration.
// Premium cinematic defaults inspired by Google Earth (dark).
// =============================================================
import type { StyleSpecification } from 'maplibre-gl';

const MAPTILER_KEY = (import.meta.env.VITE_MAPTILER_KEY as string | undefined)?.trim();

/** Default opening camera — Milano, tilted, cinematic. */
export const DEFAULT_CENTER: [number, number] = [9.1900, 45.4640]; // [lng, lat]
export const DEFAULT_ZOOM    = 11.2;
export const DEFAULT_PITCH   = 52;
export const DEFAULT_BEARING = -14;

/** Camera used when flying to a selected venue. */
export const FOCUS_ZOOM    = 15.5;
export const FOCUS_PITCH   = 58;
export const FOCUS_BEARING = 18;

/** Globe projection kicks in below this zoom for a "Google Earth" vibe. */
export const GLOBE_ZOOM_THRESHOLD = 6;

/**
 * Style URL resolver.
 * - If VITE_MAPTILER_KEY is present → MapTiler "Hybrid" (dark satellite + labels).
 * - Otherwise → CARTO Dark Matter (no key needed, vector tiles, premium dark).
 */
export function getMapStyleUrl(): string | StyleSpecification {
  if (MAPTILER_KEY) {
    return `https://api.maptiler.com/maps/hybrid/style.json?key=${MAPTILER_KEY}`;
  }
  return 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
}

/** Atmospheric fog tuned for a cinematic night globe. */
export const FOG = {
  color:         'rgb(14, 10, 32)',
  'high-color':  'rgb(36, 24, 80)',
  'horizon-blend': 0.14,
  'space-color': 'rgb(4, 4, 14)',
  'star-intensity': 0.85,
} as const;
