import { useState, useEffect, useRef } from 'react';
import { getAllCities, getDistrictsByCity, getTownshipsByDistrict, getTownshipsByCity, City, District, Township } from '@/shared/libs/api';

export function useLocationData() {
  const [cities, setCities] = useState<City[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [townships, setTownships] = useState<Township[]>([]);
  const [selectedCityId, setSelectedCityId] = useState<string>('');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [selectedTownshipId, setSelectedTownshipId] = useState<string>('');
  const [showMap, setShowMap] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  
  const citiesLoadedRef = useRef(false);

  // Load cities on mount
  useEffect(() => {
    if (citiesLoadedRef.current) return;
    citiesLoadedRef.current = true;

    const loadCities = async () => {
      try {
        const citiesData = await getAllCities();
        setCities(citiesData);
      } catch (error) {
        console.error('Error loading cities:', error);
      }
    };
    loadCities();
  }, []);

  // Load districts when city is selected
  useEffect(() => {
    if (selectedCityId) {
      const loadDistricts = async () => {
        try {
          const districtsData = await getDistrictsByCity(selectedCityId);
          setDistricts(districtsData);
          setSelectedDistrictId('');
          setSelectedTownshipId('');
          setTownships([]);
        } catch (error) {
          console.error('Error loading districts:', error);
          setDistricts([]);
        }
      };
      loadDistricts();
    } else {
      setDistricts([]);
      setSelectedDistrictId('');
      setTownships([]);
      setSelectedTownshipId('');
    }
  }, [selectedCityId]);

  // Load townships when district is selected OR when city is selected (if no districts)
  useEffect(() => {
    if (selectedDistrictId) {
      const loadTownships = async () => {
        try {
          const townshipsData = await getTownshipsByDistrict(selectedDistrictId);
          setTownships(townshipsData);
          setSelectedTownshipId('');
        } catch (error) {
          console.error('Error loading townships:', error);
          setTownships([]);
        }
      };
      loadTownships();
    } else if (selectedCityId && districts.length === 0) {
      const loadTownships = async () => {
        try {
          const townshipsData = await getTownshipsByCity(selectedCityId);
          setTownships(townshipsData);
          setSelectedTownshipId('');
        } catch (error) {
          console.error('Error loading townships:', error);
          setTownships([]);
        }
      };
      loadTownships();
    } else {
      setTownships([]);
      setSelectedTownshipId('');
    }
  }, [selectedDistrictId, selectedCityId, districts.length]);

  return {
    cities,
    districts,
    townships,
    selectedCityId,
    setSelectedCityId,
    selectedDistrictId,
    setSelectedDistrictId,
    selectedTownshipId,
    setSelectedTownshipId,
    showMap,
    setShowMap,
    selectedLocation,
    setSelectedLocation,
  };
}

