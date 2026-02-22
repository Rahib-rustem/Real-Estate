'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { ListingResponse } from '@/lib/apartments-shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { MapListingCard } from './MapListingCard';

type SnapState = 'collapsed' | 'peek' | 'expanded';

const SNAP_HEIGHTS: Record<SnapState, string> = {
  collapsed: '60px',
  peek: '200px',
  expanded: '70vh',
};

interface MapSearchMobileSheetProps {
  listings: ListingResponse[];
  loading: boolean;
  totalCount: number;
  hoveredListingId: string | null;
  selectedListingId: string | null;
  onCardHover: (id: string | null) => void;
  onCardClick: (listing: ListingResponse) => void;
}

export function MapSearchMobileSheet({
  listings,
  loading,
  totalCount,
  hoveredListingId,
  selectedListingId,
  onCardHover,
  onCardClick,
}: MapSearchMobileSheetProps) {
  const { t } = useI18n();
  const [snap, setSnap] = useState<SnapState>('peek');
  const sheetRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ y: number; time: number } | null>(null);
  const currentTranslateRef = useRef(0);

  const getSnapPx = useCallback((state: SnapState) => {
    if (typeof window === 'undefined') return 200;
    if (state === 'collapsed') return 60;
    if (state === 'peek') return 200;
    return window.innerHeight * 0.7;
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartRef.current = { y: e.touches[0].clientY, time: Date.now() };
    currentTranslateRef.current = getSnapPx(snap);
  }, [snap, getSnapPx]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current || !sheetRef.current) return;
    const deltaY = touchStartRef.current.y - e.touches[0].clientY;
    const newHeight = Math.max(60, currentTranslateRef.current + deltaY);
    sheetRef.current.style.transition = 'none';
    sheetRef.current.style.height = `${newHeight}px`;
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current || !sheetRef.current) return;
    const endY = e.changedTouches[0].clientY;
    const deltaY = touchStartRef.current.y - endY;
    const elapsed = Date.now() - touchStartRef.current.time;
    const velocity = Math.abs(deltaY) / (elapsed || 1);

    // Snap based on velocity and direction
    let target: SnapState;
    if (velocity > 0.5) {
      target = deltaY > 0 ? 'expanded' : 'collapsed';
    } else {
      const currentHeight = sheetRef.current.getBoundingClientRect().height;
      if (currentHeight < 130) target = 'collapsed';
      else if (currentHeight < 400) target = 'peek';
      else target = 'expanded';
    }

    sheetRef.current.style.transition = 'height 0.3s ease';
    sheetRef.current.style.height = SNAP_HEIGHTS[target];
    setSnap(target);
    touchStartRef.current = null;
  }, []);

  // Reset height on snap change
  useEffect(() => {
    if (sheetRef.current) {
      sheetRef.current.style.transition = 'height 0.3s ease';
      sheetRef.current.style.height = SNAP_HEIGHTS[snap];
    }
  }, [snap]);

  return (
    <div
      ref={sheetRef}
      className="lg:hidden fixed bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-sheet z-50 flex flex-col"
      style={{ height: SNAP_HEIGHTS[snap], transition: 'height 0.3s ease' }}
    >
      {/* Drag handle */}
      <div
        className="flex-shrink-0 flex flex-col items-center pt-2 pb-1 cursor-grab active:cursor-grabbing"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="w-10 h-1 bg-gray-300 rounded-full" />
        <div className="text-xs text-gray-500 font-medium mt-1">
          {loading ? t('map.searching') : t('map.listingsFound').replace('{{count}}', String(totalCount))}
        </div>
      </div>

      {/* Content */}
      <div className={`flex-1 overflow-hidden ${snap === 'collapsed' ? 'hidden' : ''}`}>
        {snap === 'peek' ? (
          // Horizontal scroll at peek
          <div className="flex gap-2 px-3 overflow-x-auto pb-2 scrollbar-hide">
            {listings.slice(0, 20).map((listing) => (
              <div key={listing.id} className="flex-shrink-0 w-[260px]">
                <MapListingCard
                  listing={listing}
                  isHighlighted={hoveredListingId === listing.id || selectedListingId === listing.id}
                  onMouseEnter={() => onCardHover(listing.id)}
                  onMouseLeave={() => onCardHover(null)}
                  onClick={() => onCardClick(listing)}
                />
              </div>
            ))}
          </div>
        ) : (
          // Vertical scroll at expanded
          <div className="overflow-y-auto h-full px-3 pb-4 space-y-1">
            {listings.map((listing) => (
              <MapListingCard
                key={listing.id}
                listing={listing}
                isHighlighted={hoveredListingId === listing.id || selectedListingId === listing.id}
                onMouseEnter={() => onCardHover(listing.id)}
                onMouseLeave={() => onCardHover(null)}
                onClick={() => onCardClick(listing)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
