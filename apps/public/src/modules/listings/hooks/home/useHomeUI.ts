import { useState } from 'react';

/**
 * UI state management hook (modals, dropdowns)
 * EXACT SAME LOGIC as in HomeView - just extracted
 */
export function useHomeUI() {
  const [showFilters, setShowFilters] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [showRooms, setShowRooms] = useState(false);
  const [showPrice, setShowPrice] = useState(false);
  const [showListingType, setShowListingType] = useState(false);
  const [showCategory, setShowCategory] = useState(false);
  const [locationTab, setLocationTab] = useState<'rayon' | 'metro' | 'nisangah'>('rayon');
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  
  return {
    showFilters,
    setShowFilters,
    showLocation,
    setShowLocation,
    showCityModal,
    setShowCityModal,
    showRooms,
    setShowRooms,
    showPrice,
    setShowPrice,
    showListingType,
    setShowListingType,
    showCategory,
    setShowCategory,
    locationTab,
    setLocationTab,
    selectedLocations,
    setSelectedLocations,
    viewMode,
    setViewMode,
  };
}

