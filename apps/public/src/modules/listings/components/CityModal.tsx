'use client';

import { useState } from 'react';
import { FilterState } from '../types';
import { Button, Input } from '@/design-system';
import { City, District, Township, getDistrictsByCity, getTownshipsByCity } from '@/shared/libs/api';
import { useI18n } from '@/shared/contexts/I18nContext';

interface CityModalProps {
  showCityModal: boolean;
  setShowCityModal: (value: boolean) => void;
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  cities: City[];
  selectedCities: City[];
  setSelectedCities: (cities: City[]) => void;
  setShowLocation: (value: boolean) => void;
  setLocationTab: (tab: 'rayon' | 'metro' | 'nisangah') => void;
  setSelectedLocations: (locations: string[]) => void;
  setBakuCityId: (id: string) => void;
  setDistricts: (districts: District[]) => void;
  setTownships: (townships: Township[]) => void;
}

export const CityModal = ({
  showCityModal,
  setShowCityModal,
  filter,
  setFilter,
  cities,
  selectedCities,
  setSelectedCities,
  setShowLocation,
  setLocationTab,
  setSelectedLocations,
  setBakuCityId,
  setDistricts,
  setTownships,
}: CityModalProps) => {
  const { t } = useI18n();
  const [citySearch, setCitySearch] = useState('');

  if (!showCityModal) return null;

  const handleCitySelect = async (city: City) => {
    // Single selection - set only this city
    setSelectedCities([city]);
    
    // Update filter with selected city
    setFilter((p) => ({ ...p, cities: [city.name] }));
    
    // Load districts for the city first - only check districts, not townships
    try {
      const cityDistricts = await getDistrictsByCity(city.id);
      
      // Only open location modal if city has DISTRICTS (not townships)
      // Townships without districts should not trigger location modal
      if (cityDistricts.length > 0) {
        // Load townships only if we have districts
        const cityTownships = await getTownshipsByCity(city.id);
        
        setBakuCityId(city.id);
        setDistricts(cityDistricts);
        setTownships(cityTownships);
        
        // Close city modal and open location modal
        setShowCityModal(false);
        setCitySearch('');
        setShowLocation(true);
        setLocationTab('rayon');
        // Initialize selectedLocations from filter.district if exists
        if (filter.district) {
          setSelectedLocations(filter.district.split(', ').filter(Boolean));
        } else {
          setSelectedLocations([]);
        }
        return;
      }
      
      // City has no districts, clear district filter and close both modals
      setFilter((p) => ({ ...p, district: undefined }));
      setSelectedLocations([]);
      setShowCityModal(false);
      setCitySearch('');
      setShowLocation(false);
      return;
    } catch (err) {
      console.error('Failed to load city districts:', err);
      // On error, clear district filter and close both modals
      setFilter((p) => ({ ...p, district: undefined }));
      setSelectedLocations([]);
      setShowCityModal(false);
      setCitySearch('');
      setShowLocation(false);
      return;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[160] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header - Fixed */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-xl font-bold text-primary-900">{t('location.modalTitle')}</h2>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setShowCityModal(false);
              setCitySearch('');
            }}
            className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg"
          >
            ✕
          </Button>
        </div>

        {/* Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Search bar */}
          <div className="mb-6">
          <Input
            type="text"
            placeholder={t('location.cityPlaceholder')}
            value={citySearch}
            onChange={(e) => setCitySearch(e.target.value)}
            className="w-full px-4 py-3"
          />
        </div>

        {/* Popular cities */}
        <div className="mb-6">
          <h3 className="text-lg font-bold text-primary-900 mb-4">{t('location.popular')}</h3>
          <div className="grid grid-cols-3 gap-3">
            {['Bakı', 'Xırdalan', 'Sumqayıt', 'Qəbələ', 'Qusar', 'Gəncə', 'Quba', 'Şamaxı', 'İsmayıllı', 'Xaçmaz']
              .filter((cityName) => !citySearch || cityName.toLowerCase().includes(citySearch.toLowerCase()))
              .map((cityName) => {
                const city = cities.find((c) => c.name === cityName);
                if (!city) return null;
                const isSelected = selectedCities.length > 0 && selectedCities[0].id === city.id;
                return (
                  <Button
                    key={city.id}
                    type="button"
                    variant="outline"
                    onClick={() => handleCitySelect(city)}
                    className={`text-left px-4 py-3 rounded-lg border flex items-center gap-3 h-auto ${
                      isSelected ? 'border-primary-900 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'border-primary-900' : 'border-gray-300'
                    }`}>
                      {isSelected && <div className="w-3 h-3 rounded-full bg-primary-900" />}
                    </div>
                    <span className={isSelected ? 'font-semibold text-primary-900' : 'text-primary-800'}>{city.name}</span>
                  </Button>
                );
              })}
          </div>
        </div>

        {/* All cities */}
        <div className="mb-6">
          <h3 className="text-lg font-bold text-primary-900 mb-4">{t('location.allCities')}</h3>
          <div className="grid grid-cols-5 gap-3">
            {cities
              .filter((city) => !citySearch || city.name.toLowerCase().includes(citySearch.toLowerCase()))
              .map((city) => {
                const isSelected = selectedCities.length > 0 && selectedCities[0].id === city.id;
                return (
                  <Button
                    key={city.id}
                    type="button"
                    variant="outline"
                    onClick={() => handleCitySelect(city)}
                    className={`text-left px-3 py-2 rounded-lg border flex items-center gap-2 h-auto ${
                      isSelected ? 'border-primary-900 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'border-primary-900' : 'border-gray-300'
                    }`}>
                      {isSelected && <div className="w-2 h-2 rounded-full bg-primary-900" />}
                    </div>
                    <span className={`text-sm ${isSelected ? 'font-semibold text-primary-900' : 'text-primary-800'}`}>{city.name}</span>
                  </Button>
                );
              })}
          </div>
        </div>
        </div>

        {/* Footer - Fixed */}
        <div className="flex justify-between p-6 border-t border-gray-200 flex-shrink-0">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              // Reset to empty selection (no default Bakı)
              setSelectedCities([]);
              setCitySearch('');
            }}
            className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold text-primary-800"
          >
            {t('filter.reset')}
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              // Since city selection happens on click, this button just closes the modal
              // If a city is selected, it's already handled in the onClick handler
              if (selectedCities.length > 0) {
                // City is already selected and processed, just close
                setShowCityModal(false);
                setCitySearch('');
              } else {
                // No city selected, just close
                setShowCityModal(false);
                setCitySearch('');
              }
            }}
            className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg hover:bg-primary-800"
          >
            {t('common.ready')}
          </Button>
        </div>
      </div>
    </div>
  );
};

