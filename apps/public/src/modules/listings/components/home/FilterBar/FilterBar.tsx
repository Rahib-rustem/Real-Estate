import {
  ListingTypeDropdown,
  CategoryDropdown,
  RoomsDropdown,
  PriceDropdown,
} from '../../index';
import type { FilterState } from '../../../types';

interface FilterBarProps {
  filter: FilterState;
  listingTypeFilter: 'sale' | 'rent' | null;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  setListingTypeFilter: (value: 'sale' | 'rent' | null) => void;
  showListingType: boolean;
  setShowListingType: (value: boolean) => void;
  showCategory: boolean;
  setShowCategory: (value: boolean) => void;
  showRooms: boolean;
  setShowRooms: (value: boolean) => void;
  showPrice: boolean;
  setShowPrice: (value: boolean) => void;
  updateUrl: (filter: FilterState, listingTypeFilter: 'sale' | 'rent' | null, useReplace?: boolean) => void;
  onLocationClick: () => void;
  onFiltersClick: () => void;
}

export function FilterBar({
  filter,
  listingTypeFilter,
  setFilter,
  setListingTypeFilter,
  showListingType,
  setShowListingType,
  showCategory,
  setShowCategory,
  showRooms,
  setShowRooms,
  showPrice,
  setShowPrice,
  updateUrl,
  onLocationClick,
  onFiltersClick,
}: FilterBarProps) {
  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-wrap gap-2 items-center">
          <ListingTypeDropdown
            filter={filter}
            setFilter={setFilter}
            listingTypeFilter={listingTypeFilter}
            setListingTypeFilter={setListingTypeFilter}
            showListingType={showListingType}
            setShowListingType={setShowListingType}
            setShowCategory={setShowCategory}
            setShowRooms={setShowRooms}
            setShowPrice={setShowPrice}
            updateUrl={updateUrl}
          />
          
          <CategoryDropdown
            filter={filter}
            setFilter={setFilter}
            listingTypeFilter={listingTypeFilter}
            showCategory={showCategory}
            setShowCategory={setShowCategory}
            setShowListingType={setShowListingType}
            setShowRooms={setShowRooms}
            setShowPrice={setShowPrice}
            updateUrl={updateUrl}
          />
          
          <RoomsDropdown
            filter={filter}
            setFilter={setFilter}
            listingTypeFilter={listingTypeFilter}
            showRooms={showRooms}
            setShowRooms={setShowRooms}
            setShowPrice={setShowPrice}
            updateUrl={updateUrl}
          />
          
          <PriceDropdown
            filter={filter}
            setFilter={setFilter}
            listingTypeFilter={listingTypeFilter}
            showPrice={showPrice}
            setShowPrice={setShowPrice}
            setShowRooms={setShowRooms}
            updateUrl={updateUrl}
          />
          
          <div className="flex-1 min-w-[220px] flex flex-wrap gap-2 items-center">
            <button
              onClick={onLocationClick}
              className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold text-left flex items-center justify-between w-full min-w-[220px]"
            >
              {/* Left side: Selected locations */}
              <div className="flex items-center flex-wrap gap-2 flex-1">
                {filter.district ? (
                  <span className="text-sm text-gray-700">
                    {filter.district.split(', ').filter(Boolean).join(', ')}
                  </span>
                ) : (
                  <span className="text-sm text-gray-400">Rayon, metro, nişangah</span>
                )}
              </div>
              
              {/* Right side: Selected city */}
              {filter.cities && filter.cities.length > 0 ? (
                <span className="text-sm font-medium ml-auto" style={{ color: '#2563eb' }}>
                  {filter.cities[0]}
                </span>
              ) : (
                <span className="text-sm text-gray-400 ml-auto">İstənilən şəhər</span>
              )}
            </button>
          </div>
          
          <button
            onClick={onFiltersClick}
            className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h10m-4 6h8" />
            </svg>
            Filtrlər
          </button>
          
          <button className="px-6 py-3 rounded-xl bg-primary-900 text-white font-semibold">
            Axtar
          </button>
        </div>
      </div>
    </div>
  );
}

