'use client';

import { FilterState } from '../../types';

interface SortDropdownProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  showSort: boolean;
  setShowSort: (value: boolean) => void;
  setShowListingType?: (value: boolean) => void;
  setShowCategory?: (value: boolean) => void;
  setShowRooms?: (value: boolean) => void;
  setShowPrice?: (value: boolean) => void;
}

type SortOption = {
  label: string;
  sortBy: 'createdAt' | 'price' | 'area' | 'pricePerSquareMeter';
  sortOrder: 'asc' | 'desc';
};

const SORT_OPTIONS: SortOption[] = [
  { label: 'Ən yenilər', sortBy: 'createdAt', sortOrder: 'desc' },
  { label: 'Sahə (azdan çoxa)', sortBy: 'area', sortOrder: 'asc' },
  { label: 'Qiymət (azdan çoxa)', sortBy: 'price', sortOrder: 'asc' },
  { label: 'Qiymət (çoxdan aza)', sortBy: 'price', sortOrder: 'desc' },
  { label: 'Qiymət/m² (azdan çoxa)', sortBy: 'pricePerSquareMeter', sortOrder: 'asc' },
  { label: 'Qiymət/m² (çoxdan aza)', sortBy: 'pricePerSquareMeter', sortOrder: 'desc' },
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
}: SortDropdownProps) => {
  const getCurrentSortLabel = () => {
    const currentSort = SORT_OPTIONS.find(
      (opt) => opt.sortBy === filter.sortBy && opt.sortOrder === filter.sortOrder
    );
    return currentSort?.label || 'Ən yenilər';
  };

  return (
    <div className="relative z-[100]">
      <button
        onClick={() => {
          setShowSort(!showSort);
          setShowListingType?.(false);
          setShowCategory?.(false);
          setShowRooms?.(false);
          setShowPrice?.(false);
        }}
        className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
      >
        {getCurrentSortLabel()}
        <span className={`text-gray-500 transition-transform ${showSort ? 'rotate-180' : ''}`}>⌄</span>
      </button>
      {showSort && (
        <>
          <div
            className="fixed inset-0 z-[95]"
            onClick={() => setShowSort(false)}
          />
          <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 w-64 z-[100] p-3">
            {SORT_OPTIONS.map((option, index) => {
              const isSelected =
                filter.sortBy === option.sortBy && filter.sortOrder === option.sortOrder;

              return (
                <button
                  key={index}
                  onClick={() => {
                    setFilter((prev) => ({
                      ...prev,
                      sortBy: option.sortBy,
                      sortOrder: option.sortOrder,
                    }));
                    setShowSort(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-2 ${
                    isSelected ? 'text-primary-900 font-semibold' : 'text-primary-800'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    isSelected ? 'border-primary-900' : 'border-gray-300'
                  }`}>
                    {isSelected && (
                      <div className="w-2 h-2 rounded-full bg-primary-900" />
                    )}
                  </div>
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
