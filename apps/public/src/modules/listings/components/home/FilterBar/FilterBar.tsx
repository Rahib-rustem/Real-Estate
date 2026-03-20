import { useRouter, usePathname } from 'next/navigation';
import {
  ListingTypeDropdown,
  CategoryDropdown,
  RoomsDropdown,
  PriceDropdown,
} from '../../index';
import type { FilterState } from '../../../types';
import { filterInputBase, filterActionButton, filterSearchButton } from '../../FilterDropdowns/filterDesignTokens';
import { Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

const LocationIcon = () => (
  <svg className="w-4 h-4 shrink-0 text-gray-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
  </svg>
);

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
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();

  const handleMapClick = () => {
    if (viewMode === 'list') {
      const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
      params.set('view', 'map');
      router.replace(pathname + '?' + params.toString());
      onViewModeChange?.('map');
    } else {
      const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
      params.delete('view');
      const search = params.toString();
      router.replace(pathname + (search ? '?' + search : ''));
      onViewModeChange?.('list');
    }
  };

  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-wrap gap-2 items-center" role="search">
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
          
          <Button
            type="button"
            variant="outline"
            onClick={onLocationClick}
            className={`${filterInputBase} flex-1 min-w-[200px] gap-2 flex-nowrap overflow-hidden [&>span]:flex [&>span]:w-full [&>span]:min-w-0 [&>span]:items-center [&>span]:justify-between`}
          >
            <span className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden shrink">
              <LocationIcon />
              {filter.district ? (
                <span className="text-body-sm text-gray-700 truncate">
                  {filter.district.split(', ').filter(Boolean).join(', ')}
                </span>
              ) : (
                <span className="text-body-sm text-gray-400 truncate">{t('filter.districtPlaceholder')}</span>
              )}
            </span>
            {filter.cities && filter.cities.length > 0 ? (
              <span className="text-body-sm font-medium text-primary-600 shrink-0 truncate max-w-[120px] whitespace-nowrap">{filter.cities[0]}</span>
            ) : (
              <span className="text-body-sm text-gray-400 shrink-0 truncate max-w-[100px] whitespace-nowrap">{t('filter.anyCity')}</span>
            )}
          </Button>
          
          <Button
            variant="outline"
            size="md"
            onClick={onFiltersClick}
            leftIcon={
              <svg className="w-4 h-4 text-gray-600 group-hover:text-primary-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            }
            className={`${filterActionButton} group hover:border-primary-400 hover:bg-primary-50/50 relative text-body-sm whitespace-nowrap shrink-0`}
          >
            {filterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-error-500 text-white text-label-xs font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center ring-2 ring-white">
                {filterCount}
              </span>
            )}
            {t('filter.filters')}
          </Button>
          
          {onViewModeChange && (
            <Button
              variant={viewMode === 'map' ? 'primary' : 'outline'}
              size="md"
              type="button"
              onClick={(e: React.MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                handleMapClick();
              }}
              leftIcon={
                viewMode === 'map' ? (
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                )
              }
              className={`${filterActionButton} text-body-sm whitespace-nowrap shrink-0 ${viewMode === 'map' ? 'bg-primary-600 border-primary-600 text-white hover:bg-primary-700 hover:border-primary-700' : ''}`}
            >
              {viewMode === 'map' ? t('filter.listView') : t('filter.mapView')}
            </Button>
          )}

          <Button
            variant="outline"
            size="md"
            type="button"
            onClick={() => updateUrl(filter, listingTypeFilter)}
            className={filterSearchButton}
          >
            {t('filter.search')}
          </Button>
        </div>
      </div>
    </div>
  );
}

