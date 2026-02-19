'use client';

import { useState, useRef, useCallback } from 'react';
import { ListingResponse } from '@/lib/apartments-shared';
import { FilterState } from '../../types';
import { useMapBounds, useMapListings } from '../../hooks/map';
import { MapSearchMap } from './MapSearchMap';
import { MapSearchSidebar } from './MapSearchSidebar';
import { MapSearchMobileSheet } from './MapSearchMobileSheet';

interface MapSearchViewProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  listingTypeFilter: 'sale' | 'rent' | null;
  updateUrl: (filter: FilterState, listingTypeFilter: 'sale' | 'rent' | null, useReplace?: boolean) => void;
}

export default function MapSearchView({
  filter,
  listingTypeFilter,
}: MapSearchViewProps) {
  const [hoveredListingId, setHoveredListingId] = useState<string | null>(null);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  const { debouncedBounds, updateBounds } = useMapBounds();
  const { listings, loading, totalCount } = useMapListings(filter, listingTypeFilter, debouncedBounds);

  const handleBoundsChange = useCallback(
    (bounds: { swLat: number; swLng: number; neLat: number; neLng: number }) => {
      updateBounds(bounds);
    },
    [updateBounds]
  );

  const handleMarkerClick = useCallback((listing: ListingResponse) => {
    setSelectedListingId(listing.id);
    // Scroll sidebar to the card
    if (sidebarRef.current) {
      const card = sidebarRef.current.querySelector(`[data-listing-id="${listing.id}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, []);

  const handleCardClick = useCallback((listing: ListingResponse) => {
    setSelectedListingId(listing.id);
  }, []);

  return (
    <div className="flex h-[calc(100vh-120px)]">
      {/* Desktop sidebar */}
      <MapSearchSidebar
        ref={sidebarRef}
        listings={listings}
        loading={loading}
        totalCount={totalCount}
        hoveredListingId={hoveredListingId}
        selectedListingId={selectedListingId}
        onCardHover={setHoveredListingId}
        onCardClick={handleCardClick}
      />

      {/* Map */}
      <MapSearchMap
        listings={listings}
        hoveredListingId={hoveredListingId}
        selectedListingId={selectedListingId}
        onBoundsChange={handleBoundsChange}
        onMarkerClick={handleMarkerClick}
        onMarkerHover={setHoveredListingId}
      />

      {/* Mobile bottom sheet */}
      <MapSearchMobileSheet
        listings={listings}
        loading={loading}
        totalCount={totalCount}
        hoveredListingId={hoveredListingId}
        selectedListingId={selectedListingId}
        onCardHover={setHoveredListingId}
        onCardClick={handleCardClick}
      />
    </div>
  );
}
