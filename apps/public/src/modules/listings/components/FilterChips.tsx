'use client';

import { FilterState } from '../types';

interface FilterChipsProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  selectedCities: Array<{ name: string }>;
  setSelectedCities: (cities: Array<{ name: string }>) => void;
  showLocation: boolean;
  setShowLocation: (value: boolean) => void;
  setSelectedLocations: (locations: string[]) => void;
  listingsLoadedRef: React.MutableRefObject<boolean>;
  loadListings: (page: number, append: boolean) => void;
}

export const FilterChips = ({
  filter,
  setFilter,
  selectedCities,
  setSelectedCities,
  showLocation,
  setShowLocation,
  setSelectedLocations,
  listingsLoadedRef,
  loadListings,
}: FilterChipsProps) => {
  return (
    <div className="flex-1 min-w-[220px] flex flex-wrap gap-2 items-center">
      {/* Selected cities in header - filter out UUIDs */}
      {filter.cities && filter.cities.length > 0 && filter.cities
        .filter((city) => {
          // Filter out UUIDs (format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)
          const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          return !uuidPattern.test(city);
        })
        .map((city) => (
          <div
            key={city}
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 text-primary-800 rounded-lg text-sm font-medium"
          >
            <span>{city}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                const updated = filter.cities?.filter((c) => c !== city) || [];
                setFilter((p) => ({ ...p, cities: updated.length > 0 ? updated : [] }));
                // Also update selectedCities state
                setSelectedCities(selectedCities.filter((c) => c.name !== city));
                // Trigger listing fetch when city is removed
                if (listingsLoadedRef.current) {
                  loadListings(1, false);
                }
              }}
              className="ml-1 hover:bg-gray-100 rounded-full p-0.5"
              aria-label={`Remove ${city}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      {/* Selected locations in header */}
      {filter.district && filter.district.split(', ').filter(Boolean).map((location) => (
        <div
          key={location}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-900 text-white rounded-lg text-sm font-medium"
        >
          <span>{location}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              const updated = filter.district?.split(', ').filter((l) => l !== location && l.trim() !== '') || [];
              setFilter((p) => ({ ...p, district: updated.length > 0 ? updated.join(', ') : undefined }));
              // Also update selectedLocations if modal is open
              if (showLocation) {
                setSelectedLocations(updated);
              }
            }}
            className="ml-1 hover:bg-primary-800 rounded-full p-0.5"
            aria-label={`Remove ${location}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
      {/* Selected listingId in header - show only if set, allow removal */}
      {filter.listingId && (
        <div
          key={filter.listingId}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-900 text-white rounded-lg text-sm font-medium"
        >
          <span>Elan: {filter.listingId}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setFilter((p) => ({ ...p, listingId: undefined }));
              // Trigger listing fetch when listingId is removed
              if (listingsLoadedRef.current) {
                loadListings(1, false);
              }
            }}
            className="ml-1 hover:bg-primary-800 rounded-full p-0.5"
            aria-label="Remove listing ID"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

