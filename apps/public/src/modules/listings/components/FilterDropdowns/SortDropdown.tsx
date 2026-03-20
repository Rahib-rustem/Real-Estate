'use client';

import { FilterState } from '../../types';
import { Button } from '@/design-system';

interface SortDropdownProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  showSort: boolean;
  setShowSort: (value: boolean) => void;
  setShowListingType?: (value: boolean) => void;
  setShowCategory?: (value: boolean) => void;
  setShowRooms?: (value: boolean) => void;
  setShowPrice?: (value: boolean) => void;
  updateUrl?: (filter: FilterState, listingTypeFilter: 'sale' | 'rent' | null) => void;
  listingTypeFilter?: 'sale' | 'rent' | null;
}

type SortOption = {
  label: string;
  sortBy: 'publishedAt' | 'updatedAt' | 'price' | 'area';
  sortOrder: 'asc' | 'desc';
};

const SORT_OPTIONS: SortOption[] = [
  { label: 'Ən yenilər', sortBy: 'publishedAt', sortOrder: 'desc' },
  { label: 'Yenilənən üzrə', sortBy: 'updatedAt', sortOrder: 'desc' },
  { label: 'Sahə (azdan çoxa)', sortBy: 'area', sortOrder: 'asc' },
  { label: 'Sahə (çoxdan aza)', sortBy: 'area', sortOrder: 'desc' },
  { label: 'Qiymət (azdan çoxa)', sortBy: 'price', sortOrder: 'asc' },
  { label: 'Qiymət (çoxdan aza)', sortBy: 'price', sortOrder: 'desc' },
];

export const SortDropdown = ({
  filter,
  setFilter,
  showSort,
  setShowSort,
  setShowListingType,
  setShowCategory,
  setShowRooms,
  setShowPrice,
  updateUrl,
  listingTypeFilter,
}: SortDropdownProps) => {
  const getCurrentSortLabel = () => {
    const currentSort = SORT_OPTIONS.find(
      (opt) => opt.sortBy === (filter.sortBy || 'publishedAt') && opt.sortOrder === (filter.sortOrder || 'desc')
    );
    return currentSort?.label || 'Ən yenilər';
  };

  return (
    <div className="relative z-[100]">
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setShowSort(!showSort);
          setShowListingType?.(false);
          setShowCategory?.(false);
          setShowRooms?.(false);
          setShowPrice?.(false);
        }}
        className="group px-4 py-3 rounded-xl border-2 border-gray-200 bg-white font-semibold flex items-center gap-2 hover:border-primary-400 hover:bg-primary-50 transition-all duration-200 shadow-sm hover:shadow-md min-w-[180px] justify-between shrink-0 flex-nowrap whitespace-nowrap"
      >
        <span className="flex items-center gap-2 text-primary-900">
          <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
          </svg>
          {getCurrentSortLabel()}
        </span>
        <svg className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${showSort ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </Button>
      {showSort && (
        <>
          <div
            className="fixed inset-0 z-[95]"
            onClick={() => setShowSort(false)}
          />
          <div className="absolute mt-2 bg-white shadow-xl rounded-2xl border-2 border-gray-100 w-72 z-[100] p-2 overflow-hidden">
            {SORT_OPTIONS.map((option, index) => {
              const isSelected =
                filter.sortBy === option.sortBy && filter.sortOrder === option.sortOrder;

              return (
                <Button
                  key={index}
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFilter((prev) => {
                      const newFilter = {
                        ...prev,
                        sortBy: option.sortBy,
                        sortOrder: option.sortOrder,
                      };
                      // Update URL if updateUrl is provided
                      if (updateUrl) {
                        setTimeout(() => {
                          updateUrl(newFilter, listingTypeFilter || null);
                        }, 0);
                      }
                      return newFilter;
                    });
                    setShowSort(false);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-150 flex items-center gap-3 ${
                    isSelected 
                      ? 'bg-gradient-to-r from-primary-50 to-primary-100 text-primary-900 font-bold border-2 border-primary-200' 
                      : 'text-gray-700 hover:bg-gray-50 hover:text-primary-900'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                    isSelected 
                      ? 'border-primary-900 bg-primary-900' 
                      : 'border-gray-300 group-hover:border-primary-400'
                  }`}>
                    {isSelected && (
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <span className="text-sm">{option.label}</span>
                </Button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
