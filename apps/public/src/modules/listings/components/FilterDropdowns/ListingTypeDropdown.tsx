'use client';

import { FilterState } from '../../types';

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
        className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
      >
        {filter.listingType === 'sale' ? 'Alış' : 'Kirayə'}
        <span className={`text-gray-500 transition-transform ${showListingType ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      {showListingType && (
        <>
          <div
            className="fixed inset-0 z-[115]"
            onClick={() => setShowListingType(false)}
          />
          <div className="absolute mt-2 bg-white shadow-lg rounded-xl border border-gray-100 w-40 z-[120]">
            <button
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${filter.listingType === 'sale' ? 'text-primary-900 font-semibold' : ''}`}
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
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${filter.listingType === 'rent' ? 'text-primary-900 font-semibold' : ''}`}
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

