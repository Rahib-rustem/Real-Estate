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
          // Only update filter if URL hasn't been parsed yet (to prevent duplicate requests)
          // If URL is already parsed and pathname starts with /baki/, cities are already set
          if (!urlParsed || !pathname?.startsWith('/baki/')) {
            // Clean any existing UUIDs and set Bakı name (not ID)
            setFilter(prev => {
              const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
              const cleanedCities = (prev.cities || []).filter((c) => !uuidPattern.test(c));
              // Only add Bakı name if it's not already there
              if (!cleanedCities.includes(baku.name)) {
                cleanedCities.push(baku.name);
              }
              return { ...prev, cities: cleanedCities };
            });
          }
          const districtsData = await getDistrictsByCity(baku.id);
          setDistricts(districtsData);
          const townshipsData = await getTownshipsByCity(baku.id);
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

