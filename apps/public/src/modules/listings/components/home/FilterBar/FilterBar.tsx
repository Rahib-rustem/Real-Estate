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
  filterCount?: number;
  viewMode?: 'list' | 'map';
  onViewModeChange?: (mode: 'list' | 'map') => void;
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
  filterCount = 0,
  viewMode = 'list',
  onViewModeChange,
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
            className="group px-4 py-3 rounded-xl border-2 border-gray-200 bg-white font-semibold flex items-center gap-2 relative hover:border-primary-400 hover:bg-primary-50 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            <svg className="w-5 h-5 text-primary-900 group-hover:text-primary-800 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            <span className="text-primary-900">Filtrlər</span>
            {filterCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-gradient-to-br from-red-500 to-red-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow-lg ring-2 ring-white animate-pulse">
                {filterCount}
              </span>
            )}
          </button>
          
          {onViewModeChange && (
            <button
              onClick={() => onViewModeChange(viewMode === 'list' ? 'map' : 'list')}
              className={`px-4 py-3 rounded-xl font-semibold flex items-center gap-2 transition-all duration-200 ${
                viewMode === 'map'
                  ? 'bg-primary-900 text-white'
                  : 'border-2 border-gray-200 bg-white text-gray-700 hover:border-primary-400 hover:bg-primary-50'
              }`}
            >
              {viewMode === 'map' ? (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                  <span className="hidden sm:inline">Siyahı</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  <span className="hidden sm:inline">Xəritədə</span>
                </>
              )}
            </button>
          )}

          <button className="px-6 py-3 rounded-xl bg-primary-900 text-white font-semibold">
            Axtar
          </button>
        </div>
      </div>
    </div>
  );
}

