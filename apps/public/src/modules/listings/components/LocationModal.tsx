'use client';

import { useState } from 'react';
import { FilterState } from '../types';
import { District, Township, MetroStation, Landmark, City } from '@/shared/libs/api';

interface LocationModalProps {
  showLocation: boolean;
  setShowLocation: (value: boolean) => void;
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  selectedLocations: string[];
  setSelectedLocations: (locations: string[]) => void;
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
  setTownships: (townships: Township[]) => void;
  getDistrictsByCity: (cityId: string) => Promise<District[]>;
  getTownshipsByCity: (cityId: string) => Promise<Township[]>;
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
}: LocationModalProps) => {
  const [locationTab, setLocationTab] = useState<'rayon' | 'metro' | 'nisangah'>('rayon');
  const [locationSearch, setLocationSearch] = useState('');

  if (!showLocation) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[160] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header - Fixed */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-xl font-bold text-primary-900">Rayon, metro, nişangah</h2>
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
              const metroStationNames = metroStations.map((m) => m.name);
              const landmarkNames = landmarks.map((l) => l.name);
              
              const rayonCount = selectedLocations.filter((loc) => {
                return !metroStationNames.includes(loc) && !landmarkNames.includes(loc);
              }).length;
              
              const metroCount = selectedLocations.filter((loc) => metroStationNames.includes(loc)).length;
              const nisangahCount = selectedLocations.filter((loc) => landmarkNames.includes(loc)).length;

              return (
                <>
                  <button
                    onClick={() => setLocationTab('rayon')}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      locationTab === 'rayon' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Rayon{rayonCount > 0 ? ` (${rayonCount})` : ''}
                  </button>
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
              );
            })()}
          </div>
          <input
            type="text"
            placeholder="Rayon, metro, nişangah"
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
                const regionDistricts = districts.filter((d) => d.name.endsWith(' r.'));
                const regularDistricts = districts.filter((d) => !d.name.endsWith(' r.'));

                const allItems: Array<{ name: string; isRegion: boolean }> = [];

                regionDistricts.forEach((region) => {
                  allItems.push({ name: region.name, isRegion: true });
                  const regionTownships = townships.filter((t) => t.districtId === region.id);
                  regionTownships.forEach((township) => {
                    allItems.push({ name: township.name, isRegion: false });
                  });
                });

                regularDistricts.forEach((district) => {
                  const districtTownships = townships.filter((t) => t.districtId === district.id);
                  if (districtTownships.length > 0) {
                    districtTownships.forEach((township) => {
                      allItems.push({ name: township.name, isRegion: false });
                    });
                  } else {
                    allItems.push({ name: district.name, isRegion: false });
                  }
                });

                const filteredItems = allItems.filter((item) =>
                  locationSearch ? item.name.toLowerCase().includes(locationSearch.toLowerCase()) : true,
                );

                return (
                  <div className="grid grid-cols-4 gap-3">
                    {filteredItems.map((item, idx) => {
                      const isSelected = selectedLocations.includes(item.name);
                      if (item.isRegion) {
                        return (
                          <div key={`region-${idx}`} className="col-span-4 font-semibold text-primary-900 py-2 border-b border-gray-200 mb-2">
                            {item.name}
                          </div>
                        );
                      }
                      return (
                        <button
                          key={`item-${idx}`}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedLocations(selectedLocations.filter((l) => l !== item.name));
                            } else {
                              setSelectedLocations([...selectedLocations, item.name]);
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
                            {item.name}
                          </div>
                        </button>
                      );
                    })}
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
                  const isSelected = selectedLocations.includes(station.name);
                  return (
                    <button
                      key={station.id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedLocations(selectedLocations.filter((l) => l !== station.name));
                        } else {
                          setSelectedLocations([...selectedLocations, station.name]);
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
                  const isSelected = selectedLocations.includes(landmark.name);
                  return (
                    <button
                      key={landmark.id}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedLocations(selectedLocations.filter((l) => l !== landmark.name));
                        } else {
                          setSelectedLocations([...selectedLocations, landmark.name]);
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
              setFilter((p) => ({ ...p, district: undefined }));
              setLocationSearch('');
            }}
            className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold"
          >
            Sıfırla
          </button>
          <button
            onClick={() => {
              const cityNames = filter.cities && filter.cities.length > 0 ? filter.cities : [];
              const locationNames = selectedLocations.length > 0 ? selectedLocations : [];
              
              if (locationNames.length > 0) {
                setFilter((p) => ({ ...p, district: locationNames.join(', ') }));
              } else {
                setFilter((p) => ({ ...p, district: undefined }));
              }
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

