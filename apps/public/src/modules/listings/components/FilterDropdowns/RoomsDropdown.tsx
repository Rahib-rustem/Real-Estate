'use client';

import { FilterState } from '../../types';
import { ROOM_OPTIONS } from '../../constants';

interface RoomsDropdownProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  listingTypeFilter: 'sale' | 'rent' | null;
  showRooms: boolean;
  setShowRooms: (value: boolean) => void;
  setShowPrice: (value: boolean) => void;
  updateUrl: (newFilter: FilterState, newListingTypeFilter: 'sale' | 'rent' | null) => void;
}

export const RoomsDropdown = ({
  filter,
  setFilter,
  listingTypeFilter,
  showRooms,
  setShowRooms,
  setShowPrice,
  updateUrl,
}: RoomsDropdownProps) => {
  return (
    <div className="relative z-[120]">
      <button
        onClick={() => {
          setShowRooms((v) => !v);
          setShowPrice(false);
        }}
        className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
      >
        Otaq sayı
        <span className="text-gray-500">⌄</span>
      </button>
      {showRooms && (
        <>
          <div
            className="fixed inset-0 z-[115]"
            onClick={() => setShowRooms(false)}
          />
          <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 p-4 flex gap-2 z-[120]">
            {ROOM_OPTIONS.map((r) => {
              const isSelected = filter.rooms?.includes(r) || false;
              return (
                <button
                  key={r}
                  onClick={() => {
                    const currentRooms = filter.rooms || [];
                    const newRooms = isSelected
                      ? currentRooms.filter((room) => room !== r)
                      : [...currentRooms, r];
                    const newFilter = { ...filter, rooms: newRooms.length > 0 ? newRooms : [] };
                    setFilter(newFilter);
                    updateUrl(newFilter, listingTypeFilter);
                  }}
                  className={`w-12 h-12 rounded-full border ${isSelected ? 'bg-primary-900 text-white' : 'bg-gray-100 text-primary-900'}`}
                >
                  {r}
                </button>
              );
            })}
            <button
              onClick={() => {
                const currentRooms: (number | '5+')[] = filter.rooms || [];
                const isSelected = currentRooms.includes('5+');
                const newRooms: (number | '5+')[] = isSelected
                  ? currentRooms.filter((room) => room !== '5+')
                  : [...currentRooms, '5+'];
                const newFilter = { ...filter, rooms: newRooms.length > 0 ? newRooms : [] };
                setFilter(newFilter);
                updateUrl(newFilter, listingTypeFilter);
              }}
              className={`w-12 h-12 rounded-full border ${filter.rooms?.includes('5+') ? 'bg-primary-900 text-white' : 'bg-gray-100 text-primary-900'}`}
            >
              5+
            </button>
          </div>
        </>
      )}
    </div>
  );
};

