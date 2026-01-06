'use client';

import { useState, useEffect } from 'react';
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
  // Local state for room selections to allow multiple clicks before applying
  const [localRooms, setLocalRooms] = useState<(number | '5+')[]>(filter.rooms || []);

  // Sync local state with filter prop when filter changes externally
  useEffect(() => {
    setLocalRooms(filter.rooms || []);
  }, [filter.rooms]);

  const handleClose = () => {
    // Create new filter with local state values
    const newFilter = {
      ...filter,
      rooms: localRooms.length > 0 ? localRooms : undefined,
    };
    // Update filter state
    setFilter(() => newFilter);
    // Update URL with the new filter immediately
    updateUrl(newFilter, listingTypeFilter);
    // Close the popup
    setShowRooms(false);
  };

  const toggleRoom = (room: number | '5+') => {
    const isSelected = localRooms.includes(room);
    if (isSelected) {
      setLocalRooms(localRooms.filter((r) => r !== room));
    } else {
      setLocalRooms([...localRooms, room]);
    }
  };

  return (
    <div className="relative z-[120]">
      <button
        onClick={() => {
          setShowRooms(!showRooms);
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
            onClick={handleClose}
          />
          <div 
            className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 p-4 flex gap-2 z-[120]"
            onClick={(e) => e.stopPropagation()}
          >
            {ROOM_OPTIONS.map((r) => {
              const isSelected = localRooms.includes(r);
              return (
                <button
                  key={r}
                  onClick={() => toggleRoom(r)}
                  className={`w-12 h-12 rounded-full border ${isSelected ? 'bg-primary-900 text-white' : 'bg-gray-100 text-primary-900'}`}
                >
                  {r}
                </button>
              );
            })}
            <button
              onClick={() => toggleRoom('5+')}
              className={`w-12 h-12 rounded-full border ${localRooms.includes('5+') ? 'bg-primary-900 text-white' : 'bg-gray-100 text-primary-900'}`}
            >
              5+
            </button>
          </div>
        </>
      )}
    </div>
  );
};

