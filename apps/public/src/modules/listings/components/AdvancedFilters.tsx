'use client';

import { useState, useEffect, useRef } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { PropertyCategory } from '@/lib/apartments-shared';
import { FilterState } from '../types';
import { ROOM_OPTIONS } from '../constants';
import { City, District, Township, getDistrictsByCity, getTownshipsByCity } from '@/shared/libs/api';
import { Input, Button } from '@/design-system';
import { cn } from '@/design-system/utils';

interface AdvancedFiltersProps {
  showFilters: boolean;
  setShowFilters: (value: boolean) => void;
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  listingTypeFilter: 'sale' | 'rent' | null;
  setListingTypeFilter: (value: 'sale' | 'rent' | null) => void;
  cities: City[];
  selectedCities: City[];
  setSelectedCities: (cities: City[]) => void;
  setShowCityModal: (value: boolean) => void;
  setShowLocation: (value: boolean) => void;
  setLocationTab: (tab: 'rayon' | 'metro' | 'nisangah') => void;
  setSelectedLocations: (locations: string[]) => void;
  setBakuCityId: (id: string) => void;
  setDistricts: (districts: District[]) => void;
  setTownships: (townships: Township[]) => void;
  updateUrl: (newFilter: FilterState, newListingTypeFilter: 'sale' | 'rent' | null, skipNavigation?: boolean) => void;
  onModalClose?: () => void;
  totalCount?: number;
  loadListings: (page: number, append: boolean) => Promise<void>;
  loading?: boolean;
}

export const AdvancedFilters = ({
  showFilters,
  setShowFilters,
  filter,
  setFilter,
  listingTypeFilter,
  setListingTypeFilter,
  cities,
  selectedCities,
  setSelectedCities,
  setShowCityModal,
  setShowLocation,
  setLocationTab,
  setSelectedLocations,
  setBakuCityId,
  setDistricts,
  setTownships,
  updateUrl,
  onModalClose,
  totalCount = 0,
  loadListings,
  loading = false,
}: AdvancedFiltersProps) => {
  const { t } = useI18n();
  const [modalCount, setModalCount] = useState(totalCount);
  const countFetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFetchingCountRef = useRef(false);

  // Sync modal count with totalCount when it changes
  useEffect(() => {
    setModalCount(totalCount);
  }, [totalCount]);

  // Function to fetch count immediately when filters change
  const fetchCount = async () => {
    if (isFetchingCountRef.current) return;
    
    isFetchingCountRef.current = true;
    try {
      // Fetch page 1 to get the count (we only need the total, not the data)
      await loadListings(1, false);
      // The count will be updated via totalCount prop
    } catch (err) {
      console.error('Failed to fetch count:', err);
    } finally {
      isFetchingCountRef.current = false;
    }
  };

  // Debounced count fetch when filter changes
  useEffect(() => {
    if (countFetchTimeoutRef.current) {
      clearTimeout(countFetchTimeoutRef.current);
    }
    
    countFetchTimeoutRef.current = setTimeout(() => {
      fetchCount();
    }, 300); // 300ms debounce

    return () => {
      if (countFetchTimeoutRef.current) {
        clearTimeout(countFetchTimeoutRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, listingTypeFilter]);

  if (!showFilters) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[150] flex items-center justify-center px-4"
      onClick={(e) => {
        // Close modal when clicking on backdrop (outside the modal content)
        if (e.target === e.currentTarget) {
          // Notify parent that modal is closing to prevent API calls
          if (onModalClose) {
            onModalClose();
          }
          setShowFilters(false);
        }
      }}
    >
      <div 
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col"
        onClick={(e) => {
          // Prevent closing when clicking inside the modal content
          e.stopPropagation();
        }}
      >
        {/* Header - Fixed */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-xl font-bold text-primary-900">{t('filter.advancedSearch')}</h2>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              // Notify parent that modal is closing to prevent API calls
              if (onModalClose) {
                onModalClose();
              }
              setShowFilters(false);
            }}
            className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg"
            aria-label={t('common.close')}
          >
            ✕
          </Button>
        </div>

        {/* Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.location')}</label>
            <div className="flex gap-2">
              <div
                className="flex-1 px-4 py-3 border border-gray-300 rounded-xl bg-white min-h-[48px] flex items-center justify-between cursor-pointer"
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const hasCity = filter.cities && filter.cities.length > 0;
                  
                  // If no city selected, open City modal
                  if (!hasCity) {
                    setShowLocation(false);
                    setSelectedCities([]);
                    setShowCityModal(true);
                    return;
                  }
                  
                  // City is selected - check if it has districts/townships/metro/landmarks
                  const selectedCityName = filter.cities[0];
                  const selectedCityObj = cities.find((c) => c.name === selectedCityName);
                  
                  if (!selectedCityObj) {
                    // City object not found, open City modal
                    setShowLocation(false);
                    setShowCityModal(true);
                    return;
                  }
                  
                  try {
                    // Check if city has districts or townships
                    const [cityDistricts, cityTownships] = await Promise.all([
                      getDistrictsByCity(selectedCityObj.id),
                      getTownshipsByCity(selectedCityObj.id),
                    ]);
                    
                    // Only Bakı has Metro and Nişangah (landmarks)
                    const cityNameLower = selectedCityName.toLowerCase().trim();
                    const isBaku = cityNameLower === 'bakı' || cityNameLower === 'baku';
                    
                    // Check if city has districts or townships (actual data exists)
                    const districtsCount = Array.isArray(cityDistricts) ? cityDistricts.length : 0;
                    const townshipsCount = Array.isArray(cityTownships) ? cityTownships.length : 0;
                    const hasDistricts = districtsCount > 0;
                    const hasTownships = townshipsCount > 0;
                    const hasDistrictsOrTownships = hasDistricts || hasTownships;
                    
                    // Logic:
                    // - Only Bakı has Metro and Nişangah
                    // - If city is Bakı → always open Location modal (has metro/landmarks)
                    // - If city is NOT Bakı → open Location modal if it has districts OR townships (if they exist)
                    // - Otherwise → open City modal
                    const hasLocations = isBaku ? true : hasDistrictsOrTownships;
                    
                    console.log('City location check:', {
                      cityName: selectedCityName,
                      cityNameLower,
                      isBaku,
                      districtsCount,
                      townshipsCount,
                      hasDistricts,
                      hasTownships,
                      hasDistrictsOrTownships,
                      hasLocations,
                      willOpen: hasLocations ? 'Location Modal' : 'City Modal'
                    });
                    
                    if (hasLocations) {
                      // City has locations - open Location modal
                      setBakuCityId(selectedCityObj.id);
                      setDistricts(cityDistricts);
                      setTownships(cityTownships);
                      setShowCityModal(false);
                      setShowLocation(true);
                      setLocationTab('rayon');
                      if (filter.district) {
                        setSelectedLocations(filter.district.split(', ').filter(Boolean));
                      } else {
                        setSelectedLocations([]);
                      }
                    } else {
                      // City has no locations - open City modal to change city
                      console.log('City has no locations, opening City modal');
                      setShowLocation(false);
                      if (filter.cities && filter.cities.length > 0) {
                        const selectedCityObjects = cities.filter((c) => filter.cities.includes(c.name));
                        setSelectedCities(selectedCityObjects);
                      } else {
                        setSelectedCities([]);
                      }
                      setShowCityModal(true);
                    }
                  } catch (err) {
                    console.error('Failed to check city locations:', err);
                    // On error, open city modal
                    setShowLocation(false);
                    if (filter.cities && filter.cities.length > 0) {
                      const selectedCityObjects = cities.filter((c) => filter.cities.includes(c.name));
                      setSelectedCities(selectedCityObjects);
                    } else {
                      setSelectedCities([]);
                    }
                    setShowCityModal(true);
                  }
                }}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0 flex-nowrap overflow-hidden">
                  {(() => {
                    const locationNames = filter.district ? filter.district.split(', ').filter(Boolean) : [];
                    
                    // If no locations selected, show default text
                    if (locationNames.length === 0) {
                      return <span className="text-gray-400 truncate min-w-0">{t('filter.districtPlaceholder')}</span>;
                    }
                    
                    // Show selected locations (districts, townships, metro, landmarks)
                    return <span className="text-gray-700 truncate min-w-0">{locationNames.join(', ')}</span>;
                  })()}
                </div>
                {(() => {
                  const cityNames = filter.cities && filter.cities.length > 0 ? filter.cities : [];
                  
                  // If no city selected, show "İstənilən şəhər" on right
                  if (cityNames.length === 0) {
                    return <span className="text-gray-400 ml-auto shrink-0 truncate max-w-[100px]">{t('filter.anyCity')}</span>;
                  }
                  
                  // Show selected city name on right (not clickable - entire div is clickable)
                  const bakuCities = cityNames.filter((city) => {
                    const cityLower = city.toLowerCase();
                    return cityLower === 'bakı' || cityLower === 'baku';
                  });
                  const nonBakuCities = cityNames.filter((city) => {
                    const cityLower = city.toLowerCase();
                    return cityLower !== 'bakı' && cityLower !== 'baku';
                  });
                  
                  if (bakuCities.length > 0) {
                    return <span className="text-primary-600 font-medium ml-auto shrink-0 truncate max-w-[120px]">{bakuCities[0]}</span>;
                  }
                  if (nonBakuCities.length > 0) {
                    return <span className="text-gray-700 ml-auto shrink-0 truncate max-w-[120px]">{nonBakuCities.join(', ')}</span>;
                  }
                  return <span className="text-gray-400 ml-auto shrink-0 truncate max-w-[100px]">{t('filter.anyCity')}</span>;
                })()}
              </div>
            </div>
          </div>

          {/* Alqı-satqı növü */}
          <div>
            <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.operationType')}</label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFilter((p) => ({ ...p, listingType: 'sale' }));
                  setListingTypeFilter('sale');
                }}
                className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                  filter.listingType === 'sale' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                }`}
              >
                {t('nav.sale')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFilter((p) => ({ ...p, listingType: 'rent' }));
                  setListingTypeFilter('rent');
                }}
                className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                  filter.listingType === 'rent' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                }`}
              >
                {t('nav.rent')}
              </Button>
            </div>
          </div>

          {/* Əmlakın növü - bina.az style: Yeni tikili and Köhnə tikili are separate categories */}
          <div>
            <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.propertyType')}</label>
            <div className="flex flex-wrap gap-2">
              {[
                { tKey: 'filter.newConstruction', value: PropertyCategory.NEW_CONSTRUCTION, commercialType: null },
                { tKey: 'filter.oldConstruction', value: PropertyCategory.APARTMENTS, commercialType: null },
                { tKey: 'filter.houseGarden', value: PropertyCategory.HOUSES, commercialType: null },
                { tKey: 'filter.office', value: PropertyCategory.COMMERCIAL, commercialType: 'office' as const },
                { tKey: 'filter.garage', value: PropertyCategory.COMMERCIAL, commercialType: 'garage' as const },
                { tKey: 'filter.land', value: PropertyCategory.LAND, commercialType: null },
                { tKey: 'filter.object', value: PropertyCategory.COMMERCIAL, commercialType: 'object' as const },
              ].map((item) => {
                const isSelected = filter.propertyCategory === item.value && 
                  (item.commercialType === null ? filter.commercialType === null : filter.commercialType === item.commercialType);
                return (
                  <Button
                    key={item.tKey}
                    type="button"
                    variant="outline"
                    onClick={() => setFilter((p) => ({ 
                      ...p, 
                      propertyCategory: item.value, 
                      commercialType: item.commercialType,
                      buildingType: null, // Remove buildingType - not needed with bina.az style
                      officeType: null,
                    }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      isSelected ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    {t(item.tKey)}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Ofis növü - Only for Ofis */}
          {filter.commercialType === 'office' && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.buildingType')}</label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'business_center' ? null : 'business_center' }))}
                  className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                    filter.officeType === 'business_center' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                  }`}
                >
                  {t('filter.businessCenter')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'house_apartment' ? null : 'house_apartment' }))}
                  className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                    filter.officeType === 'house_apartment' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                  }`}
                >
                  {t('filter.houseApartment')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'villa' ? null : 'villa' }))}
                  className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                    filter.officeType === 'villa' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                  }`}
                >
                  {t('filter.villa')}
                </Button>
              </div>
            </div>
          )}

          {/* Qiymət */}
          <div>
            <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.priceLabel')}</label>
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder={t('filter.min')}
                value={filter.minPrice?.toString() || ''}
                onChange={(e) => setFilter((p) => ({ ...p, minPrice: e.target.value ? Number(e.target.value) : undefined }))}
                containerClassName="flex-1"
              />
              <Input
                type="number"
                placeholder={t('filter.max')}
                value={filter.maxPrice?.toString() || ''}
                onChange={(e) => setFilter((p) => ({ ...p, maxPrice: e.target.value ? Number(e.target.value) : undefined }))}
                containerClassName="flex-1"
              />
            </div>
            {/* Çıxarış var / İpoteka var - Only for Sale */}
            {filter.listingType === 'sale' && (
              <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1 mt-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFilter((p) => ({ ...p, hasTitleDeed: !p.hasTitleDeed }))}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    filter.hasTitleDeed
                      ? "bg-primary-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('listingDetail.hasTitleDeed')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFilter((p) => ({ ...p, hasMortgage: !p.hasMortgage }))}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    filter.hasMortgage
                      ? "bg-primary-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('listingDetail.hasMortgage')}
                </Button>
              </div>
            )}
          </div>

          {/* Otaq sayı - Not for Qaraj, Torpaq, and Obyekt */}
          {filter.commercialType !== 'garage' && filter.propertyCategory !== PropertyCategory.LAND && filter.commercialType !== 'object' && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.roomsCount')}</label>
              <div className="flex gap-2">
                {ROOM_OPTIONS.map((r) => {
                  const isSelected = filter.rooms?.includes(r) || false;
                  return (
                    <Button
                      key={r}
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setFilter((p) => {
                          const currentRooms: (number | '5+')[] = p.rooms || [];
                          const newRooms: (number | '5+')[] = isSelected
                            ? currentRooms.filter((room) => room !== r)
                            : [...currentRooms, r];
                          return { ...p, rooms: newRooms.length > 0 ? newRooms : [] };
                        });
                      }}
                      className={`w-12 h-12 rounded-full border-2 font-semibold ${
                        isSelected ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      {r}
                    </Button>
                  );
                })}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setFilter((p) => {
                      const currentRooms: (number | '5+')[] = p.rooms || [];
                      const isSelected = currentRooms.includes('5+');
                      const newRooms: (number | '5+')[] = isSelected
                        ? currentRooms.filter((room) => room !== '5+')
                        : [...currentRooms, '5+'];
                      return { ...p, rooms: newRooms.length > 0 ? newRooms : [] };
                    });
                  }}
                  className={`px-4 h-12 rounded-full border-2 font-semibold ${
                    filter.rooms?.includes('5+') ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                  }`}
                >
                  {t('filter.roomsFivePlus')}
                </Button>
              </div>
            </div>
          )}

          {/* Təmir - Not for Qaraj and Torpaq */}
          {filter.commercialType !== 'garage' && filter.propertyCategory !== PropertyCategory.LAND && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.renovation')}</label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilter((p) => ({ ...p, renovation: 'any' }))}
                  className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                    filter.renovation === 'any' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                  }`}
                >
                  {t('filter.noPreference')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilter((p) => ({ ...p, renovation: 'renovated' }))}
                  className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                    filter.renovation === 'renovated' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                  }`}
                >
                  {t('filter.renovated')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilter((p) => ({ ...p, renovation: 'not_renovated' }))}
                  className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                    filter.renovation === 'not_renovated' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                  }`}
                >
                  {t('filter.notRenovated')}
                </Button>
              </div>
            </div>
          )}

          {/* Kirayə növü - Only for rent */}
          {filter.listingType === 'rent' && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.rentalType')}</label>
              <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFilter((p) => ({ ...p, rentalType: p.rentalType === 'daily' ? null : 'daily' }))}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    filter.rentalType === 'daily'
                      ? "bg-primary-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('filter.daily')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFilter((p) => ({ ...p, rentalType: p.rentalType === 'long_term' ? null : 'long_term' }))}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    filter.rentalType === 'long_term'
                      ? "bg-primary-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('filter.longTerm')}
                </Button>
              </div>
            </div>
          )}

          {/* Sahə (m²) - Not for Torpaq */}
          {filter.propertyCategory !== PropertyCategory.LAND && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.areaM2')}</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder={t('filter.min')}
                  value={filter.minArea?.toString() || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, minArea: e.target.value ? Number(e.target.value) : undefined }))}
                  containerClassName="flex-1"
                />
                <Input
                  type="number"
                  placeholder={t('filter.max')}
                  value={filter.maxArea?.toString() || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, maxArea: e.target.value ? Number(e.target.value) : undefined }))}
                  containerClassName="flex-1"
                />
              </div>
            </div>
          )}

          {/* Sahə (sot) - Only for Torpaq */}
          {filter.propertyCategory === PropertyCategory.LAND && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.areaSot')}</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder={t('filter.min')}
                  value={filter.minLandAreaSot?.toString() || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, minLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                  containerClassName="flex-1"
                />
                <Input
                  type="number"
                  placeholder={t('filter.max')}
                  value={filter.maxLandAreaSot?.toString() || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, maxLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                  containerClassName="flex-1"
                />
              </div>
            </div>
          )}

          {/* Torpağın sahəsi (sot) - Only for Həyət evi/Bağ evi */}
          {filter.propertyCategory === PropertyCategory.HOUSES && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.landAreaSot')}</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder={t('filter.min')}
                  value={filter.minLandAreaSot?.toString() || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, minLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                  containerClassName="flex-1"
                />
                <Input
                  type="number"
                  placeholder={t('filter.max')}
                  value={filter.maxLandAreaSot?.toString() || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, maxLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                  containerClassName="flex-1"
                />
              </div>
            </div>
          )}

          {/* Mərtəbə - Only for Mənzil */}
          {filter.propertyCategory === PropertyCategory.APARTMENTS && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.floor')}</label>
              <div className="flex gap-2 mb-2">
                <Input
                  type="number"
                  placeholder={t('filter.min')}
                  value={filter.minFloor?.toString() || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, minFloor: e.target.value ? Number(e.target.value) : undefined }))}
                  containerClassName="flex-1"
                />
                <Input
                  type="number"
                  placeholder={t('filter.max')}
                  value={filter.maxFloor?.toString() || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, maxFloor: e.target.value ? Number(e.target.value) : undefined }))}
                  containerClassName="flex-1"
                />
              </div>
              <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFilter((p) => {
                      // If "Yalnız ən üst" is selected, don't allow "1-ci olmasın"
                      if (p.onlyTopFloor) return p;
                      return { ...p, excludeFirstFloor: !p.excludeFirstFloor };
                    });
                  }}
                  disabled={filter.onlyTopFloor}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    filter.excludeFirstFloor
                      ? "bg-primary-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('filter.excludeFirstFloor')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFilter((p) => {
                      if (p.onlyTopFloor) return p;
                      return { ...p, excludeTopFloor: !p.excludeTopFloor };
                    });
                  }}
                  disabled={filter.onlyTopFloor}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    filter.excludeTopFloor
                      ? "bg-primary-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('filter.excludeTopFloor')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFilter((p) => {
                      const newOnlyTopFloor = !p.onlyTopFloor;
                      return {
                        ...p,
                        onlyTopFloor: newOnlyTopFloor,
                        excludeFirstFloor: newOnlyTopFloor ? false : p.excludeFirstFloor,
                        excludeTopFloor: newOnlyTopFloor ? false : p.excludeTopFloor,
                      };
                    });
                  }}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    filter.onlyTopFloor
                      ? "bg-primary-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('filter.onlyTopFloor')}
                </Button>
              </div>
            </div>
          )}

          {/* Satıcı - Only for sale: Mənzil, Ofis, Qaraj, Obyekt */}
          {filter.listingType === 'sale' && filter.propertyCategory !== PropertyCategory.HOUSES && filter.propertyCategory !== PropertyCategory.LAND && (
            <div>
              <label className="block text-sm font-semibold text-primary-800 mb-2">{t('filter.seller')}</label>
              <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFilter((p) => ({ ...p, onlyDevelopers: !p.onlyDevelopers }))}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    filter.onlyDevelopers
                      ? "bg-primary-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('filter.onlyDevelopers')}
                </Button>
              </div>
            </div>
          )}

          {/* Listing number */}
          <div>
            <Input
              label={t('filter.listingNumber')}
              type="text"
              placeholder={t('filter.listingNumberPlaceholder')}
              value={filter.listingId || ''}
              onChange={(e) => setFilter((p) => ({ ...p, listingId: e.target.value || undefined }))}
            />
          </div>
          </div>
        </div>

        {/* Footer - Fixed */}
        <div className="flex justify-between p-6 border-t border-gray-200 flex-shrink-0">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setListingTypeFilter(null);
              setFilter(() => ({
                search: '',
                cities: [],
                listingType: 'sale',
                propertyCategory: null,
                commercialType: null,
                buildingType: null,
                officeType: null,
                minPrice: undefined,
                maxPrice: undefined,
                rooms: [],
                sortBy: 'createdAt',
                sortOrder: 'desc',
                district: undefined,
                metroStationIds: undefined,
                landmarkIds: undefined,
                hasTitleDeed: false,
                hasMortgage: false,
                renovation: 'any',
                rentalType: null,
                minArea: undefined,
                maxArea: undefined,
                minLandAreaSot: undefined,
                maxLandAreaSot: undefined,
                minFloor: undefined,
                maxFloor: undefined,
                excludeFirstFloor: false,
                excludeTopFloor: false,
                onlyTopFloor: false,
                onlyDevelopers: false,
                listingId: undefined,
              }));
              setSelectedCities([]);
              setSelectedLocations([]);
            }}
            className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold"
          >
            {t('filter.reset')}
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              // Notify parent that modal is closing to prevent API calls
              if (onModalClose) {
                onModalClose();
              }
              setShowFilters(false);
            }}
            disabled={loading}
            className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              t('common.loading')
            ) : modalCount > 0 ? (
              t('filter.showListingsCount').replace('{{count}}', String(modalCount))
            ) : (
              t('filter.showListings')
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

