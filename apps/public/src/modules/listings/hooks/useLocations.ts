import { useState, useEffect, useRef } from 'react';
import {
  getAllCities,
  getDistrictsByCity,
  getTownshipsByCity,
  getAllMetroStations,
  getAllLandmarks,
  City,
  District,
  Township,
  MetroStation,
  Landmark,
} from '@/shared/libs/api';
import { FilterState } from '../types';

export const useLocations = (
  filter: FilterState,
  setFilter: (updater: (prev: FilterState) => FilterState) => void,
  urlParsed: boolean,
  pathname: string | null
) => {
  const [districts, setDistricts] = useState<District[]>([]);
  const [townships, setTownships] = useState<Township[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCities, setSelectedCities] = useState<City[]>([]);
  const [bakuCityId, setBakuCityId] = useState<string>('');
  const [metroStations, setMetroStations] = useState<MetroStation[]>([]);
  const [landmarks, setLandmarks] = useState<Landmark[]>([]);
  const locationsLoadedRef = useRef(false);

  // Load cities, districts, townships, metro stations, and landmarks
  useEffect(() => {
    // Prevent duplicate calls in React StrictMode
    if (locationsLoadedRef.current) return;
    locationsLoadedRef.current = true;

    async function loadLocations() {
      try {
        const [citiesData, metroStationsData, landmarksData] = await Promise.all([
          getAllCities(),
          getAllMetroStations(),
          getAllLandmarks(),
        ]);
        setCities(citiesData);
        setMetroStations(metroStationsData);
        setLandmarks(landmarksData);
        const baku = citiesData.find((c) => c.name.toLowerCase() === 'bakı' || c.name.toLowerCase() === 'baku');
        if (baku) {
          // Set Bakı as default city - use city NAME, not ID
          setBakuCityId(baku.id);
          setSelectedCities([baku]);
          const firstSegment = pathname?.split('/').filter(Boolean)[0];
          const isExplicitCityInPath =
            firstSegment && firstSegment !== 'baki' && firstSegment !== 'baku';
          const hasSelectedCity = (filter.cities || []).length > 0;

          // Only update filter if URL hasn't been parsed yet AND no explicit city is in the path
          // This prevents briefly showing the correct city and then overriding it with Bakı
          if (!urlParsed && !isExplicitCityInPath && !hasSelectedCity) {
            // Clean any existing UUIDs and set Bakı name (not ID)
            // Only set Bakı if no city is already selected (to allow user to select different city)
            setFilter(prev => {
              const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
              const cleanedCities = (prev.cities || []).filter((c) => !uuidPattern.test(c));
              // Only set Bakı if no valid city is already selected
              if (cleanedCities.length === 0) {
                return { ...prev, cities: [baku.name] };
              }
              // If a city is already selected, don't override it
              return prev;
            });
          }
          const [districtsData, townshipsData] = await Promise.all([
            getDistrictsByCity(baku.id),
            getTownshipsByCity(baku.id),
          ]);
          setDistricts(districtsData);
          setTownships(townshipsData);
        }
      } catch (err) {
        console.error('Failed to load locations:', err);
      }
    }
    loadLocations();
  }, [urlParsed, pathname, setFilter]);

  return {
    districts,
    setDistricts,
    townships,
    setTownships,
    cities,
    selectedCities,
    setSelectedCities,
    bakuCityId,
    metroStations,
    landmarks,
  };
};
