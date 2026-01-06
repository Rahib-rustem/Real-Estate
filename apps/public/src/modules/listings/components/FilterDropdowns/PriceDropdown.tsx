'use client';

import { useState, useEffect } from 'react';
import { FilterState } from '../../types';

interface PriceDropdownProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  listingTypeFilter: 'sale' | 'rent' | null;
  showPrice: boolean;
  setShowPrice: (value: boolean) => void;
  setShowRooms: (value: boolean) => void;
  updateUrl: (newFilter: FilterState, newListingTypeFilter: 'sale' | 'rent' | null) => void;
}

export const PriceDropdown = ({
  filter,
  setFilter,
  listingTypeFilter,
  showPrice,
  setShowPrice,
  setShowRooms,
  updateUrl,
}: PriceDropdownProps) => {
  // Local state for price inputs to ensure we have the latest values
  const [localMinPrice, setLocalMinPrice] = useState<number | undefined>(filter.minPrice);
  const [localMaxPrice, setLocalMaxPrice] = useState<number | undefined>(filter.maxPrice);

  // Sync local state with filter prop when filter changes externally
  useEffect(() => {
    setLocalMinPrice(filter.minPrice);
    setLocalMaxPrice(filter.maxPrice);
  }, [filter.minPrice, filter.maxPrice]);

  const handleClose = () => {
    console.log('[PriceDropdown] handleClose called', { 
      localMinPrice, 
      localMaxPrice, 
      currentFilterMinPrice: filter.minPrice, 
      currentFilterMaxPrice: filter.maxPrice 
    });
    // Create new filter with local state values
    const newFilter = {
      ...filter,
      minPrice: localMinPrice,
      maxPrice: localMaxPrice,
    };
    console.log('[PriceDropdown] New filter with prices:', {
      minPrice: newFilter.minPrice,
      maxPrice: newFilter.maxPrice,
      fullFilter: newFilter
    });
    // Update filter state
    setFilter(() => {
      console.log('[PriceDropdown] setFilter callback - updating filter state');
      return newFilter;
    });
    // Update URL with the new filter immediately
    console.log('[PriceDropdown] Calling updateUrl with:', { 
      minPrice: newFilter.minPrice, 
      maxPrice: newFilter.maxPrice 
    });
    updateUrl(newFilter, listingTypeFilter);
    // Close the popup
    setShowPrice(false);
  };

  return (
    <div className="relative z-[120]">
      <button
        onClick={() => {
          setShowPrice(!showPrice);
          setShowRooms(false);
        }}
        className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
      >
        Qiymət, ₼
        <span className="text-gray-500">⌄</span>
      </button>
      {showPrice && (
        <>
          <div
            className="fixed inset-0 z-[115]"
            onClick={handleClose}
          />
          <div 
            className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 p-3 z-[120]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="min."
                value={localMinPrice ?? ''}
                onChange={(e) => setLocalMinPrice(e.target.value ? Number(e.target.value) : undefined)}
                className="w-24 px-3 py-2 border rounded-lg"
              />
              <input
                type="number"
                placeholder="maks."
                value={localMaxPrice ?? ''}
                onChange={(e) => setLocalMaxPrice(e.target.value ? Number(e.target.value) : undefined)}
                className="w-24 px-3 py-2 border rounded-lg"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

