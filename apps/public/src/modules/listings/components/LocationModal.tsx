'use client';

import { useState, useEffect } from 'react';
import { FilterState } from '../types';
import { District, Township, MetroStation, Landmark, City, getTownshipsByDistrict } from '@/shared/libs/api';

interface LocationModalProps {
  showLocation: boolean;
  setShowLocation: (value: boolean) => void;
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  selectedLocations: string[];
  setSelectedLocations: React.Dispatch<React.SetStateAction<string[]>>;
  districts: District[];
  townships: Township[];
  metroStations: MetroStation[];
  landmarks: Landmark[];
  cities: City[];
  selectedCities: City[];
  setSelectedCities: (cities: City[]) => void;
  setShowCityModal: (value: boolean) => void;
  setBakuCityId: (id: string) => void;
  setDistricts: (districts: District[]) => void;
  setTownships: React.Dispatch<React.SetStateAction<Township[]>>;
  getDistrictsByCity: (cityId: string) => Promise<District[]>;
  getTownshipsByCity: (cityId: string) => Promise<Township[]>;
  getTownshipsByDistrict: (districtId: string) => Promise<Township[]>;
}

export const LocationModal = ({
  showLocation,
  setShowLocation,
  filter,
  setFilter,
  selectedLocations,
  setSelectedLocations,
  districts,
  townships,
  metroStations,
  landmarks,
  cities,
  selectedCities,
  setSelectedCities,
  setShowCityModal,
  setBakuCityId,
  setDistricts,
  setTownships,
  getDistrictsByCity,
  getTownshipsByCity,
  getTownshipsByDistrict,
}: LocationModalProps) => {
  const [locationTab, setLocationTab] = useState<'rayon' | 'metro' | 'nisangah'>('rayon');
  const [locationSearch, setLocationSearch] = useState('');
  const [loadedTownshipsByDistrict, setLoadedTownshipsByDistrict] = useState<Map<string, Township[]>>(new Map());
  const [loadingTownships, setLoadingTownships] = useState<Set<string>>(new Set());
  
  // Separate state for metro stations and landmarks (by ID)
  const [selectedMetroIds, setSelectedMetroIds] = useState<string[]>(filter.metroStationIds || []);
  const [selectedLandmarkIds, setSelectedLandmarkIds] = useState<string[]>(filter.landmarkIds || []);
  
  // Initialize metro/landmark IDs from filter when modal opens
  useEffect(() => {
    if (showLocation) {
      setSelectedMetroIds(filter.metroStationIds || []);
      setSelectedLandmarkIds(filter.landmarkIds || []);
    }
  }, [showLocation, filter.metroStationIds, filter.landmarkIds]);

  // Check if selected city is Bakı (only Bakı has Metro and Nişangah)
  const selectedCityName = filter.cities && filter.cities.length > 0 ? filter.cities[0] : null;
  const selectedCity = selectedCityName 
    ? cities.find((c) => c.name === selectedCityName)
    : null;
  const isBaku = selectedCityName 
    ? (selectedCityName.toLowerCase() === 'bakı' || selectedCityName.toLowerCase() === 'baku')
    : false;

  // Reset tab to 'rayon' if non-Bakı city is selected and current tab is metro or nisangah
  useEffect(() => {
    if (!isBaku && (locationTab === 'metro' || locationTab === 'nisangah')) {
      setLocationTab('rayon');
    }
  }, [isBaku, locationTab]);

  // Load townships for districts that don't have townships yet
  useEffect(() => {
    if (locationTab !== 'rayon' || !showLocation) return;

    const loadTownshipsForDistricts = async () => {
      const districtsToLoad = districts.filter((district) => {
        // Check if we already have townships for this district
        const existingTownships = townships.filter((t) => t.districtId === district.id);
        const loadedTownships = loadedTownshipsByDistrict.get(district.id);
        
        // If we have townships from city API or already loaded, skip
        if (existingTownships.length > 0 || loadedTownships) {
          return false;
        }
        
        // Don't load if already loading
        if (loadingTownships.has(district.id)) {
          return false;
        }
        
        return true;
      });

      for (const district of districtsToLoad) {
        setLoadingTownships((prev) => new Set(prev).add(district.id));
        try {
          const districtTownships = await getTownshipsByDistrict(district.id);
          setLoadedTownshipsByDistrict((prev) => {
            const newMap = new Map(prev);
            newMap.set(district.id, districtTownships);
            return newMap;
          });
          // Also update the main townships state
          setTownships((prevTownships: Township[]) => {
            const existingIds = new Set(prevTownships.map((t: Township) => t.id));
            const newTownships = districtTownships.filter((t: Township) => !existingIds.has(t.id));
            return [...prevTownships, ...newTownships];
          });
        } catch (error) {
          console.error(`Failed to load townships for district ${district.id}:`, error);
        } finally {
          setLoadingTownships((prev) => {
            const newSet = new Set(prev);
            newSet.delete(district.id);
            return newSet;
          });
        }
      }
    };

    loadTownshipsForDistricts();
  }, [districts, townships, locationTab, showLocation, getTownshipsByDistrict, setTownships, loadedTownshipsByDistrict, loadingTownships]);

  if (!showLocation) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[160] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header - Fixed */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-xl font-bold text-primary-900">
            {isBaku ? 'Rayon, metro, nişangah' : 'Rayon'}
          </h2>
          <button
            onClick={() => {
              setShowLocation(false);
              setLocationSearch('');
            }}
            className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg"
          >
            ✕
          </button>
        </div>

        {/* Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Selected locations display */}
          {selectedLocations.length > 0 && (
          <div className="mb-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-primary-800 mr-2">Seçilmiş:</span>
              {selectedLocations.map((location) => (
                <div
                  key={location}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-900 text-white rounded-lg text-sm font-medium"
                >
                  <span>{location}</span>
                  <button
                    onClick={() => {
                      const updated = selectedLocations.filter((l) => l !== location);
                      setSelectedLocations(updated);
                      if (filter.district) {
                        const filterLocations = filter.district.split(', ').filter((l) => l !== location);
                        setFilter((p) => ({ ...p, district: filterLocations.length > 0 ? filterLocations.join(', ') : undefined }));
                      }
                    }}
                    className="ml-1 hover:bg-primary-800 rounded-full p-0.5"
                    aria-label={`Remove ${location}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* City selector and tabs */}
        <div className="mb-4 flex items-center gap-2">
          <button
            onClick={() => {
              if (filter.cities && filter.cities.length > 0) {
                const selectedCityObjects = cities.filter((c) => filter.cities.includes(c.name));
                setSelectedCities(selectedCityObjects);
              } else {
                setSelectedCities([]);
              }
              setShowCityModal(true);
            }}
            className="px-4 py-2 rounded-lg border border-gray-300 bg-gray-50 font-semibold flex items-center gap-2 hover:bg-gray-100"
          >
            Şəhər: {selectedCities.length > 0 ? (selectedCities.length === 1 ? selectedCities[0].name : `${selectedCities.length} şəhər`) : 'İstənilən şəhər'}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <div className="flex gap-2 flex-1">
            {(() => {
              // Count districts and townships separately
              const districtNames = districts.map((d) => d.name);
              const townshipNames = townships.map((t) => t.name);
              
              // Count selected districts (not townships)
              const selectedDistricts = selectedLocations.filter((loc) => 
                districtNames.includes(loc) && !townshipNames.includes(loc)
              );
              
              // Count selected townships (not districts)
              const selectedTownships = selectedLocations.filter((loc) => 
                townshipNames.includes(loc)
              );
              
              // Total rayon count = districts + townships
              const rayonCount = selectedDistricts.length + selectedTownships.length;
              // Use IDs for metro and landmarks
              const metroCount = selectedMetroIds.length;
              const nisangahCount = selectedLandmarkIds.length;

              return (
                <>
                  <button
                    onClick={() => setLocationTab('rayon')}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      locationTab === 'rayon' 
                        ? (isBaku ? 'bg-primary-900 text-white border-primary-900' : 'bg-transparent text-primary-800 border-primary-800')
                        : (isBaku ? 'bg-white text-primary-800 border-gray-300' : 'bg-transparent text-primary-800 border-gray-300')
                    }`}
                  >
                    Rayon{rayonCount > 0 ? ` (${rayonCount})` : ''}
                  </button>
                  {/* Only show Metro and Nişangah tabs for Bakı */}
                  {isBaku && (
                    <>
                      <button
                        onClick={() => setLocationTab('metro')}
                        className={`px-4 py-2 rounded-lg border font-semibold ${
                          locationTab === 'metro' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        Metro{metroCount > 0 ? ` (${metroCount})` : ''}
                      </button>
                      <button
                        onClick={() => setLocationTab('nisangah')}
                        className={`px-4 py-2 rounded-lg border font-semibold ${
                          locationTab === 'nisangah' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        Nişangah{nisangahCount > 0 ? ` (${nisangahCount})` : ''}
                      </button>
                    </>
                  )}
                </>
              );
            })()}
          </div>
          <input
            type="text"
            placeholder={(() => {
              const hasAnySelection = selectedLocations.length > 0 || selectedMetroIds.length > 0 || selectedLandmarkIds.length > 0;
              if (!hasAnySelection) {
                return isBaku ? 'Rayon, metro, nişangah' : 'Rayon';
              }
              
              // Get selected districts and townships
              const districtNames = districts.map((d) => d.name);
              const townshipNames = townships.map((t) => t.name);
              
              const selectedDistricts = selectedLocations.filter((loc) => 
                districtNames.includes(loc) && !townshipNames.includes(loc)
              );
              const selectedTownships = selectedLocations.filter((loc) => 
                townshipNames.includes(loc)
              );
              
              // Get metro station names from IDs
              const selectedMetroNames = selectedMetroIds
                .map(id => metroStations.find(m => m.id === id)?.name)
                .filter((name): name is string => !!name);
              
              // Get landmark names from IDs
              const selectedLandmarkNames = selectedLandmarkIds
                .map(id => landmarks.find(l => l.id === id)?.name)
                .filter((name): name is string => !!name);
              
              const parts: string[] = [];
              if (selectedDistricts.length > 0 || selectedTownships.length > 0) {
                parts.push([...selectedDistricts, ...selectedTownships].join(', '));
              }
              if (selectedMetroNames.length > 0) {
                parts.push(selectedMetroNames.join(', '));
              }
              if (selectedLandmarkNames.length > 0) {
                parts.push(selectedLandmarkNames.join(', '));
              }
              
              return parts.length > 0 ? parts.join(', ') : (isBaku ? 'Rayon, metro, nişangah' : 'Rayon');
            })()}
            value={locationSearch}
            onChange={(e) => setLocationSearch(e.target.value)}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl"
          />
        </div>

        {/* Content based on active tab */}
        <div className="mb-6">
          {locationTab === 'rayon' && (
            <div>
              {(() => {
                // Separate districts into regions (ending with " r.") and regular districts
                const regionDistricts = districts.filter((d) => d.name.endsWith(' r.'));
                const regularDistricts = districts.filter((d) => !d.name.endsWith(' r.'));

                // Build a structure: district/region -> townships
                const districtGroups: Array<{
                  district: District;
                  townships: Township[];
                  isRegion: boolean;
                }> = [];

                // Add region districts with their townships
                regionDistricts.forEach((region) => {
                  // Get townships from both the main townships array and loaded townships
                  const regionTownshipsFromMain = townships.filter((t) => t.districtId === region.id);
                  const regionTownshipsFromLoaded = loadedTownshipsByDistrict.get(region.id) || [];
                  
                  // Combine and deduplicate by id
                  const allRegionTownships = [...regionTownshipsFromMain, ...regionTownshipsFromLoaded];
                  const uniqueRegionTownships = Array.from(
                    new Map(allRegionTownships.map((t) => [t.id, t])).values()
                  );
                  
                  districtGroups.push({
                    district: region,
                    townships: uniqueRegionTownships,
                    isRegion: true,
                  });
                });

                // Add regular districts with their townships
                regularDistricts.forEach((district) => {
                  // Get townships from both the main townships array and loaded townships
                  const districtTownshipsFromMain = townships.filter((t) => t.districtId === district.id);
                  const districtTownshipsFromLoaded = loadedTownshipsByDistrict.get(district.id) || [];
                  
                  // Combine and deduplicate by id
                  const allDistrictTownships = [...districtTownshipsFromMain, ...districtTownshipsFromLoaded];
                  const uniqueDistrictTownships = Array.from(
                    new Map(allDistrictTownships.map((t) => [t.id, t])).values()
                  );
                  
                  districtGroups.push({
                    district,
                    townships: uniqueDistrictTownships,
                    isRegion: false,
                  });
                });

                // Filter groups based on search
                const filteredGroups = districtGroups.filter((group) => {
                  if (locationSearch) {
                    const searchLower = locationSearch.toLowerCase();
                    const districtMatches = group.district.name.toLowerCase().includes(searchLower);
                    const townshipMatches = group.townships.some((t) => t.name.toLowerCase().includes(searchLower));
                    return districtMatches || townshipMatches;
                  }
                  return true;
                });

                // Distribute groups across 4 columns, keeping districts with their townships together
                const columns: Array<Array<{
                  district: District;
                  townships: Township[];
                  isRegion: boolean;
                }>> = [[], [], [], []];

                filteredGroups.forEach((group, idx) => {
                  const columnIndex = idx % 4;
                  columns[columnIndex].push(group);
                });

                return (
                  <div className="grid grid-cols-4 gap-x-4">
                    {columns.map((column, colIdx) => (
                      <div key={`col-${colIdx}`} className="flex flex-col">
                        {column.map((group, groupIdx) => {
                          const filteredTownships = locationSearch
                            ? group.townships.filter((t) =>
                                t.name.toLowerCase().includes(locationSearch.toLowerCase())
                              )
                            : group.townships;

                          // Check if all townships in this district are selected
                          const allTownshipsSelected = filteredTownships.length > 0 && 
                            filteredTownships.every((t) => selectedLocations.includes(t.name));
                          const someTownshipsSelected = filteredTownships.some((t) => selectedLocations.includes(t.name));
                          const districtIsSelected = selectedLocations.includes(group.district.name);

                          return (
                            <div key={`group-${group.district.id}-${groupIdx}`} className="mb-4">
                              {/* District/Region Header with Checkbox */}
                              <button
                                onClick={() => {
                                  if (allTownshipsSelected || districtIsSelected) {
                                    // Deselect district and all its townships
                                    const townshipNames = filteredTownships.map((t) => t.name);
                                    setSelectedLocations((prev) => 
                                      prev.filter((l) => l !== group.district.name && !townshipNames.includes(l))
                                    );
                                  } else {
                                    // Select district and all its townships
                                    const townshipNames = filteredTownships.map((t) => t.name);
                                    const newLocations = [...selectedLocations];
                                    
                                    // Add district if not already there
                                    if (!newLocations.includes(group.district.name)) {
                                      newLocations.push(group.district.name);
                                    }
                                    
                                    // Add all townships that aren't already selected
                                    townshipNames.forEach((name) => {
                                      if (!newLocations.includes(name)) {
                                        newLocations.push(name);
                                      }
                                    });
                                    
                                    setSelectedLocations(newLocations);
                                  }
                                }}
                                className={`w-full text-left font-semibold text-blue-600 py-2 border-b border-gray-200 mb-2 flex items-center gap-2 hover:bg-gray-50 px-2 rounded ${
                                  allTownshipsSelected || districtIsSelected ? 'bg-primary-50' : ''
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={allTownshipsSelected || districtIsSelected}
                                  onChange={() => {}}
                                  className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                                />
                                <span>{group.district.name}</span>
                                {someTownshipsSelected && !allTownshipsSelected && (
                                  <span className="text-xs text-gray-500 ml-auto">
                                    ({filteredTownships.filter((t) => selectedLocations.includes(t.name)).length}/{filteredTownships.length})
                                  </span>
                                )}
                              </button>
                              
                              {/* Townships under this district */}
                              {filteredTownships.length > 0 ? (
                                <div className="flex flex-col gap-1">
                                  {filteredTownships.map((township) => {
                                    const isSelected = selectedLocations.includes(township.name);
                                    return (
                                      <button
                                        key={`township-${township.id}`}
                                        onClick={() => {
                                          if (isSelected) {
                                            // Remove township and check if we should also remove district
                                            const updated = selectedLocations.filter((l) => l !== township.name);
                                            // If district was selected, remove it too
                                            if (updated.includes(group.district.name)) {
                                              setSelectedLocations(updated.filter((l) => l !== group.district.name));
                                            } else {
                                              setSelectedLocations(updated);
                                            }
                                          } else {
                                            // Add township
                                            const updated = [...selectedLocations, township.name];
                                            // If all townships are now selected, also add district
                                            const allSelected = filteredTownships.every((t) => 
                                              t.id === township.id || updated.includes(t.name)
                                            );
                                            if (allSelected && !updated.includes(group.district.name)) {
                                              updated.push(group.district.name);
                                            }
                                            setSelectedLocations(updated);
                                          }
                                        }}
                                        className={`text-left px-2 py-1.5 rounded border text-sm ${
                                          isSelected
                                            ? 'border-primary-800 text-primary-900 font-semibold bg-primary-50'
                                            : 'border-gray-200 text-primary-800 hover:bg-gray-50'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2">
                                          <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => {}}
                                            className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                                          />
                                          <span>{township.name}</span>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : (
                                // If no townships but district matches search, show district as selectable
                                locationSearch &&
                                group.district.name.toLowerCase().includes(locationSearch.toLowerCase()) && (
                                  <button
                                    onClick={() => {
                                      const isSelected = selectedLocations.includes(group.district.name);
                                      if (isSelected) {
                                        setSelectedLocations(selectedLocations.filter((l) => l !== group.district.name));
                                      } else {
                                        setSelectedLocations([...selectedLocations, group.district.name]);
                                      }
                                    }}
                                    className={`text-left px-2 py-1.5 rounded border text-sm ${
                                      selectedLocations.includes(group.district.name)
                                        ? 'border-primary-800 text-primary-900 font-semibold bg-primary-50'
                                        : 'border-gray-200 text-primary-800 hover:bg-gray-50'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={selectedLocations.includes(group.district.name)}
                                        onChange={() => {}}
                                        className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                                      />
                                      <span>{group.district.name}</span>
                                    </div>
                                  </button>
                                )
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {locationTab === 'metro' && (
            <div className="grid grid-cols-4 gap-3">
              {metroStations
                .filter((station) => (locationSearch ? station.name.toLowerCase().includes(locationSearch.toLowerCase()) : true))
                .map((station) => {
                  const isSelected = selectedMetroIds.includes(station.id);
                  return (
                    <button
                      key={station.id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedMetroIds(selectedMetroIds.filter((id) => id !== station.id));
                        } else {
                          setSelectedMetroIds([...selectedMetroIds, station.id]);
                        }
                      }}
                      className={`text-left px-3 py-2 rounded-lg border ${
                        isSelected ? 'border-primary-800 text-primary-900 font-semibold bg-primary-50' : 'border-gray-200 text-primary-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                        />
                        {station.name}
                      </div>
                    </button>
                  );
                })}
            </div>
          )}

          {locationTab === 'nisangah' && (
            <div className="grid grid-cols-4 gap-3">
              {landmarks
                .filter((landmark) => (locationSearch ? landmark.name.toLowerCase().includes(locationSearch.toLowerCase()) : true))
                .map((landmark) => {
                  const isSelected = selectedLandmarkIds.includes(landmark.id);
                  return (
                    <button
                      key={landmark.id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedLandmarkIds(selectedLandmarkIds.filter((id) => id !== landmark.id));
                        } else {
                          setSelectedLandmarkIds([...selectedLandmarkIds, landmark.id]);
                        }
                      }}
                      className={`text-left px-3 py-2 rounded-lg border ${
                        isSelected ? 'border-primary-800 text-primary-900 font-semibold bg-primary-50' : 'border-gray-200 text-primary-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                        />
                        {landmark.name}
                      </div>
                    </button>
                  );
                })}
            </div>
          )}
          </div>
        </div>

        {/* Footer - Fixed */}
        <div className="flex justify-between p-6 border-t border-gray-200 flex-shrink-0">
          <button
            onClick={() => {
              setSelectedLocations([]);
              setSelectedMetroIds([]);
              setSelectedLandmarkIds([]);
              setFilter((p) => ({ 
                ...p, 
                district: undefined,
                metroStationIds: undefined,
                landmarkIds: undefined
              }));
              setLocationSearch('');
            }}
            className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold"
          >
            Sıfırla
          </button>
          <button
            onClick={() => {
              // Separate districts/townships (names) from metro/landmarks (IDs)
              const districtNames = selectedLocations.length > 0 ? selectedLocations : [];
              
              setFilter((p) => ({
                ...p,
                district: districtNames.length > 0 ? districtNames.join(', ') : undefined,
                metroStationIds: selectedMetroIds.length > 0 ? selectedMetroIds : undefined,
                landmarkIds: selectedLandmarkIds.length > 0 ? selectedLandmarkIds : undefined,
              }));
              setShowLocation(false);
              setLocationSearch('');
            }}
            className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg"
          >
            Axtarışa əlavə et
          </button>
        </div>
      </div>
    </div>
  );
};

