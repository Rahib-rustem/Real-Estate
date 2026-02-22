'use client';

import { FilterState } from '../../types';
import { ChevronDownIcon } from '@/shared/components/layouts/HeaderIcons';
import { filterDropdownTrigger, filterDropdownPanel } from './filterDesignTokens';

interface ListingTypeDropdownProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  listingTypeFilter: 'sale' | 'rent' | null;
  setListingTypeFilter: (value: 'sale' | 'rent' | null) => void;
  showListingType: boolean;
  setShowListingType: (value: boolean) => void;
  setShowCategory: (value: boolean) => void;
  setShowRooms: (value: boolean) => void;
  setShowPrice: (value: boolean) => void;
  updateUrl: (newFilter: FilterState, newListingTypeFilter: 'sale' | 'rent' | null) => void;
}

export const ListingTypeDropdown = ({
  filter,
  setFilter,
  listingTypeFilter,
  setListingTypeFilter,
  showListingType,
  setShowListingType,
  setShowCategory,
  setShowRooms,
  setShowPrice,
  updateUrl,
}: ListingTypeDropdownProps) => {
  return (
    <div className="relative z-[120]">
      <button
        onClick={() => {
          setShowListingType(!showListingType);
          setShowCategory(false);
          setShowRooms(false);
          setShowPrice(false);
        }}
        className={filterDropdownTrigger}
      >
        <span className="truncate">{filter.listingType === 'sale' ? 'Alış' : 'Kirayə'}</span>
        <span className={`ml-2 flex-shrink-0 text-gray-500 transition-transform duration-200 ${showListingType ? 'rotate-180' : ''}`}>
          <ChevronDownIcon />
        </span>
      </button>
      {showListingType && (
        <>
          <div
            className="fixed inset-0 z-[115]"
            onClick={() => setShowListingType(false)}
          />
          <div className={`${filterDropdownPanel} w-[140px]`}>
            <button
              className={`w-full text-left px-4 py-2.5 text-body-sm transition-colors ${filter.listingType === 'sale' ? 'text-primary-600 font-semibold bg-primary-50' : 'text-gray-700 hover:bg-gray-50'}`}
              onClick={() => {
                const newFilter = { ...filter, listingType: 'sale' as const };
                setFilter(() => newFilter);
                setListingTypeFilter('sale');
                setShowListingType(false);
                updateUrl(newFilter, 'sale');
              }}
            >
              Alış
            </button>
            <button
              className={`w-full text-left px-4 py-2.5 text-body-sm transition-colors ${filter.listingType === 'rent' ? 'text-primary-600 font-semibold bg-primary-50' : 'text-gray-700 hover:bg-gray-50'}`}
              onClick={() => {
                const newFilter = { ...filter, listingType: 'rent' as const };
                setFilter(() => newFilter);
                setListingTypeFilter('rent');
                setShowListingType(false);
                updateUrl(newFilter, 'rent');
              }}
            >
              Kirayə
            </button>
          </div>
        </>
      )}
    </div>
  );
};

