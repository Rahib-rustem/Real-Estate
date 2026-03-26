'use client';

import { useI18n } from '@/shared/contexts/I18nContext';
import { FilterState } from '../types';
import { PropertyCategory } from '@/lib/apartments-shared';
import { Button } from '@/design-system';
import { PROPERTY_CATEGORY_OPTIONS } from '../constants';
import { City } from '@/shared/libs/api';

interface FilterChipsProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  selectedCities: City[];
  setSelectedCities: (cities: City[]) => void;
  showLocation: boolean;
  setShowLocation: (value: boolean) => void;
  setSelectedLocations: (locations: string[]) => void;
  listingsLoadedRef: React.MutableRefObject<boolean>;
  loadListings: (page: number, append: boolean) => void;
  updateUrl?: (filter: FilterState, listingTypeFilter: 'sale' | 'rent' | null) => void;
  listingTypeFilter?: 'sale' | 'rent' | null;
  metroStations?: Array<{ id: string; name: string }>;
  landmarks?: Array<{ id: string; name: string }>;
}

const formatPrice = (price: number): string => {
  return Math.round(price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';
};

const getCategoryLabel = (filter: FilterState): { label: string; key?: string } | null => {
  if (!filter.propertyCategory) return null;
  
  if (filter.propertyCategory === PropertyCategory.APARTMENTS && !filter.commercialType) {
    return { label: 'filter.oldConstruction', key: 'filter.oldConstruction' };
  }
  
  const category = PROPERTY_CATEGORY_OPTIONS.find(
    (opt) => opt.value === filter.propertyCategory && 
    (opt.commercialType === null ? filter.commercialType === null : opt.commercialType === filter.commercialType)
  );
  
  if (category && category.value !== null) {
    return { label: category.label, key: category.labelKey };
  }
  
  return null;
};

export const FilterChips = ({
  filter,
  setFilter,
  selectedCities,
  setSelectedCities,
  showLocation,
  setShowLocation,
  setSelectedLocations,
  listingsLoadedRef,
  loadListings,
  updateUrl,
  listingTypeFilter,
  metroStations = [],
  landmarks = [],
}: FilterChipsProps) => {
  const { t } = useI18n();
  const handleRemoveFilter = (updateFn: (prev: FilterState) => FilterState) => {
    // Apply the filter update and get the new filter state
    setFilter((prevFilter) => {
      const newFilter = updateFn(prevFilter);
      
      // Trigger URL update and listing fetch after state update
      if (listingsLoadedRef.current) {
        setTimeout(() => {
          if (updateUrl) {
            updateUrl(newFilter, listingTypeFilter || null);
          }
          loadListings(1, false);
        }, 0);
      }
      
      return newFilter;
    });
  };

  // Check if we have non-default filters
  // Don't show chips for default values: Mənzil (APARTMENTS), Bakı city, sale listing type
  const hasNonDefaultCity = filter.cities && filter.cities.length > 0 && filter.cities.some(c => {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidPattern.test(c)) return false;
    // Don't show Bakı as a filter chip (it's the default)
    return c.toLowerCase() !== 'bakı' && c.toLowerCase() !== 'baku';
  });
  
  const hasNonDefaultCategory = filter.propertyCategory !== PropertyCategory.APARTMENTS || 
                                 filter.buildingType !== null || 
                                 filter.commercialType !== null;
  
  const hasAnyFilters = 
    hasNonDefaultCity ||
    filter.district ||
    filter.minPrice !== undefined ||
    filter.maxPrice !== undefined ||
    (filter.rooms && filter.rooms.length > 0) ||
    hasNonDefaultCategory ||
    filter.hasTitleDeed ||
    filter.hasMortgage ||
    (filter.renovation && filter.renovation !== 'any') ||
    filter.onlyDevelopers ||
    filter.listingId ||
    (filter.metroStationIds && filter.metroStationIds.length > 0) ||
    (filter.landmarkIds && filter.landmarkIds.length > 0);

  if (!hasAnyFilters) {
    return null;
  }

  return (
    <div className="bg-gradient-to-b from-gray-50 to-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center gap-2 mb-2">
          <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">{t('filter.activeFilters')}</span>
        </div>
        <div className="flex flex-wrap gap-2.5 items-center">
          {/* Category/Building Type - Only show if not default (Mənzil) */}
          {(() => {
            const categoryInfo = getCategoryLabel(filter);
            if (categoryInfo) {
              const displayLabel = categoryInfo.key ? t(categoryInfo.key) : categoryInfo.label;
              return (
                <div className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-primary-900 to-primary-800 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200">
                  <span className="flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    {displayLabel}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      handleRemoveFilter((p) => ({ 
                        ...p, 
                        propertyCategory: PropertyCategory.APARTMENTS,
                        buildingType: null,
                        commercialType: null,
                        officeType: null,
                      }));
                    }}
                    className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                    aria-label={t('filter.removeCategory')}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </Button>
                </div>
              );
            }
            return null;
          })()}

          {/* Selected cities - filter out UUIDs and default Bakı */}
          {filter.cities && filter.cities.length > 0 && filter.cities
            .filter((city) => {
              const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
              if (uuidPattern.test(city)) return false;
              // Don't show Bakı as a filter chip (it's the default)
              return city.toLowerCase() !== 'bakı' && city.toLowerCase() !== 'baku';
            })
            .map((city) => (
              <div
                key={city}
                className="group inline-flex items-center gap-2 px-3.5 py-2 bg-white border-2 border-gray-200 text-primary-800 rounded-xl text-sm font-semibold shadow-sm hover:border-primary-300 hover:shadow-md transition-all duration-200"
              >
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {city}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    const updated = filter.cities?.filter((c) => c !== city) || [];
                    setSelectedCities(selectedCities.filter((c) => c.name !== city));
                    handleRemoveFilter((p) => ({ ...p, cities: updated.length > 0 ? updated : [] }));
                  }}
                  className="ml-0.5 hover:bg-gray-100 rounded-full p-0.5 min-w-0 h-auto"
                  aria-label={t('filter.removeCity').replace('{{city}}', city)}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>
            ))}
          {/* Room count */}
          {filter.rooms && filter.rooms.length > 0 && filter.rooms.map((room) => (
            <div
              key={room}
              className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-primary-900 to-primary-800 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200"
            >
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                {room === '5+' ? '5+' : `${room} ${t('listingCard.roomsSuffix')}`}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  const updated = filter.rooms?.filter((r) => r !== room) || [];
                  handleRemoveFilter((p) => ({ ...p, rooms: updated.length > 0 ? updated : undefined }));
                }}
                className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                aria-label={t('filter.removeRooms').replace('{{count}}', String(room))}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
          ))}

          {/* Price range */}
          {(filter.minPrice !== undefined || filter.maxPrice !== undefined) && (
            <div className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-primary-900 to-primary-800 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {filter.minPrice !== undefined && filter.maxPrice !== undefined
                  ? `${formatPrice(filter.minPrice)} - ${formatPrice(filter.maxPrice)}`
                  : filter.minPrice !== undefined
                  ? `${formatPrice(filter.minPrice)}+`
                  : `-${formatPrice(filter.maxPrice!)}`}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  handleRemoveFilter((p) => ({ ...p, minPrice: undefined, maxPrice: undefined }));
                }}
                className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                aria-label={t('filter.removePrice')}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
          )}

          {/* Selected locations */}
          {filter.district && filter.district.split(', ').filter(Boolean).map((location) => (
            <div
              key={location}
              className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-primary-900 to-primary-800 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200"
            >
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {location}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  const updated = filter.district?.split(', ').filter((l) => l !== location && l.trim() !== '') || [];
                  if (showLocation) {
                    setSelectedLocations(updated);
                  }
                  handleRemoveFilter((p) => ({ ...p, district: updated.length > 0 ? updated.join(', ') : undefined }));
                }}
                className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                aria-label={t('filter.removeLocation').replace('{{location}}', location)}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
          ))}

          {/* Other filters */}
          {filter.hasTitleDeed && (
            <div className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t('listingDetail.hasTitleDeed')}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  handleRemoveFilter((p) => ({ ...p, hasTitleDeed: false }));
                }}
                className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                aria-label={t('filter.removeTitleDeed')}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
          )}

          {filter.hasMortgage && (
            <div className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t('listingDetail.hasMortgage')}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  handleRemoveFilter((p) => ({ ...p, hasMortgage: false }));
                }}
                className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                aria-label={t('filter.removeMortgage')}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
          )}

          {filter.renovation && filter.renovation !== 'any' && (
            <div className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
                </svg>
                {filter.renovation === 'renovated' ? t('filter.renovated') : t('filter.notRenovated')}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  handleRemoveFilter((p) => ({ ...p, renovation: 'any' }));
                }}
                className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                aria-label={t('filter.removeRenovation')}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
          )}

          {filter.onlyDevelopers && (
            <div className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                {t('filter.onlyDevelopers')}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  handleRemoveFilter((p) => ({ ...p, onlyDevelopers: false }));
                }}
                className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                aria-label="Remove developers filter"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
          )}
          {/* Selected metro stations */}
          {filter.metroStationIds && filter.metroStationIds.length > 0 && filter.metroStationIds.map((metroId) => {
            const metro = metroStations.find((m) => m.id === metroId);
            if (!metro) return null;
            return (
              <div
                key={metroId}
                className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200"
              >
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  {t('filter.metroPrefix')} {metro.name}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    const updated = filter.metroStationIds?.filter((id) => id !== metroId) || [];
                    handleRemoveFilter((p) => ({ ...p, metroStationIds: updated.length > 0 ? updated : undefined }));
                  }}
                  className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                  aria-label={t('filter.removeMetro').replace('{{name}}', metro.name)}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>
            );
          })}

          {/* Selected landmarks */}
          {filter.landmarkIds && filter.landmarkIds.length > 0 && filter.landmarkIds.map((landmarkId) => {
            const landmark = landmarks.find((l) => l.id === landmarkId);
            if (!landmark) return null;
            return (
              <div
                key={landmarkId}
                className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200"
              >
                <span className="flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {t('filter.landmarkPrefix')} {landmark.name}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    const updated = filter.landmarkIds?.filter((id) => id !== landmarkId) || [];
                    handleRemoveFilter((p) => ({ ...p, landmarkIds: updated.length > 0 ? updated : undefined }));
                  }}
                  className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                  aria-label={t('filter.removeLandmark').replace('{{name}}', landmark.name)}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>
            );
          })}

          {/* Selected listingId */}
          {filter.listingId && (
            <div className="group inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                </svg>
                {t('filter.listingPrefix')} {filter.listingId}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  handleRemoveFilter((p) => ({ ...p, listingId: undefined }));
                }}
                className="ml-0.5 hover:bg-white/20 rounded-full p-0.5 min-w-0 h-auto"
                aria-label={t('filter.removeListingId')}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

