'use client';

import { forwardRef } from 'react';
import { ListingResponse } from '@/lib/apartments-shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { MapListingCard } from './MapListingCard';

interface MapSearchSidebarProps {
  listings: ListingResponse[];
  loading: boolean;
  totalCount: number;
  hoveredListingId: string | null;
  selectedListingId: string | null;
  onCardHover: (id: string | null) => void;
  onCardClick: (listing: ListingResponse) => void;
}

export const MapSearchSidebar = forwardRef<HTMLDivElement, MapSearchSidebarProps>(
  function MapSearchSidebar(
    { listings, loading, totalCount, hoveredListingId, selectedListingId, onCardHover, onCardClick },
    ref
  ) {
    const { t } = useI18n();
    return (
      <div className="w-[380px] flex-shrink-0 border-r border-gray-200 bg-white flex flex-col h-full hidden lg:flex">
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-100 flex-shrink-0">
          <span className="text-sm font-semibold text-gray-900">
            {loading ? t('map.searching') : t('map.listingsFound').replace('{{count}}', String(totalCount))}
          </span>
        </div>

        {/* Scrollable listing list */}
        <div ref={ref} className="flex-1 overflow-y-auto">
          {loading && listings.length === 0 ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <div className="w-[120px] h-[90px] bg-gray-200 rounded-md flex-shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 bg-gray-200 rounded w-2/3" />
                    <div className="h-3 bg-gray-200 rounded w-full" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
              <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p className="text-sm text-gray-500 font-medium">{t('map.noListingsInArea')}</p>
              <p className="text-xs text-gray-400 mt-1">{t('map.moveMapOrFilters')}</p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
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
);
