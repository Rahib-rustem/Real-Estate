import { useState, useRef, useCallback } from 'react';

export interface MapBounds {
  swLat: number;
  swLng: number;
  neLat: number;
  neLng: number;
}

/**
 * Tracks Google Map bounds with 500ms debounce and significance check.
 * Skips update if bounds moved less than 0.5% of viewport.
 */
export function useMapBounds() {
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [debouncedBounds, setDebouncedBounds] = useState<MapBounds | null>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const lastBoundsRef = useRef<MapBounds | null>(null);

  const updateBounds = useCallback((newBounds: MapBounds) => {
    setBounds(newBounds);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      // Significance check: skip if bounds moved < 0.5% of viewport
      const prev = lastBoundsRef.current;
      if (prev) {
        const latSpan = Math.abs(newBounds.neLat - newBounds.swLat);
        const lngSpan = Math.abs(newBounds.neLng - newBounds.swLng);
        const threshold = 0.005;

        const latDelta = Math.abs(newBounds.swLat - prev.swLat) / (latSpan || 1);
        const lngDelta = Math.abs(newBounds.swLng - prev.swLng) / (lngSpan || 1);

        if (latDelta < threshold && lngDelta < threshold) {
          return;
        }
      }

      lastBoundsRef.current = newBounds;
      setDebouncedBounds(newBounds);
    }, 500);
  }, []);

  return { bounds, debouncedBounds, updateBounds };
}
