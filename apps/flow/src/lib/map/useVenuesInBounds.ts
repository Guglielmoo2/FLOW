// =============================================================
// useVenuesInBounds — debounced viewport query hook.
// Calls venueService.listInBounds(bbox) after the map stops moving.
// =============================================================
import { useEffect, useRef, useState } from 'react';
import { venueService } from '@shared/data/venues';
import type { Venue } from '@shared/domain/types';
import type { MapBounds } from '@shared/domain/contracts';

const DEBOUNCE_MS = 220;

export function useVenuesInBounds(bounds: MapBounds | null) {
  const [venues,  setVenues]  = useState<Venue[]>([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<Error | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (!bounds) return;
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(async () => {
      const id = ++reqIdRef.current;
      setLoading(true);
      try {
        const rows = await venueService.listInBounds(bounds);
        if (reqIdRef.current === id) {
          setVenues(rows);
          setError(null);
        }
      } catch (err) {
        if (reqIdRef.current === id) setError(err as Error);
        // eslint-disable-next-line no-console
        console.error('[FLOW/map] listInBounds failed', err);
      } finally {
        if (reqIdRef.current === id) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds?.south, bounds?.west, bounds?.north, bounds?.east]);

  return { venues, loading, error };
}
