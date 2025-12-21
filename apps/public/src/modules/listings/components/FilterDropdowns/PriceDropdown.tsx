'use client';

import { FilterState } from '../../types';

interface PriceDropdownProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  showPrice: boolean;
  setShowPrice: (value: boolean) => void;
  setShowRooms: (value: boolean) => void;
}

export const PriceDropdown = ({
  filter,
  setFilter,
  showPrice,
  setShowPrice,
  setShowRooms,
}: PriceDropdownProps) => {
  return (
    <div className="relative z-[120]">
      <button
        onClick={() => {
          setShowPrice((v) => !v);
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
            onClick={() => setShowPrice(false)}
          />
          <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 p-3 z-[120]">
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="min."
                value={filter.minPrice ?? ''}
                onChange={(e) => setFilter((p) => ({ ...p, minPrice: e.target.value ? Number(e.target.value) : undefined }))}
                className="w-24 px-3 py-2 border rounded-lg"
              />
              <input
                type="number"
                placeholder="maks."
                value={filter.maxPrice ?? ''}
                onChange={(e) => setFilter((p) => ({ ...p, maxPrice: e.target.value ? Number(e.target.value) : undefined }))}
                className="w-24 px-3 py-2 border rounded-lg"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

