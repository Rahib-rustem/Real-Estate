'use client';

import { useState, useEffect } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { FilterState } from '../../types';
import { Button, Input } from '@/design-system';
import { ChevronDownIcon } from '@/shared/components/layouts/HeaderIcons';
import { filterDropdownTrigger, filterDropdownPanel } from './filterDesignTokens';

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
  const { t } = useI18n();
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
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setShowPrice(!showPrice);
          setShowRooms(false);
        }}
        className={filterDropdownTrigger}
        rightIcon={
          <span className={`text-gray-500 transition-transform duration-200 ${showPrice ? 'rotate-180' : ''}`}>
            <ChevronDownIcon />
          </span>
        }
      >
        <span className="truncate">{t('filter.price')}</span>
      </Button>
      {showPrice && (
        <>
          <div
            className="fixed inset-0 z-[115]"
            onClick={handleClose}
          />
          <div 
            className={`${filterDropdownPanel} p-3 left-0 w-[200px]`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder={t('filter.min')}
                value={localMinPrice !== undefined ? String(localMinPrice) : ''}
                onChange={(e) => setLocalMinPrice(e.target.value ? Number(e.target.value) : undefined)}
                className="w-24 px-3 py-2"
              />
              <Input
                type="number"
                placeholder={t('filter.max')}
                value={localMaxPrice !== undefined ? String(localMaxPrice) : ''}
                onChange={(e) => setLocalMaxPrice(e.target.value ? Number(e.target.value) : undefined)}
                className="w-24 px-3 py-2"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

