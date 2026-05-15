"use client";

import { useState, useEffect } from "react";
import { FilterState } from "../types";
import {
  District,
  Township,
  MetroStation,
  Landmark,
  City,
  getTownshipsByDistrict,
} from "@/shared/libs/api";
import { Input, Button, Checkbox } from "@/design-system";
import { useI18n } from "@/shared/contexts/I18nContext";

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
  const { t } = useI18n();
  const [locationTab, setLocationTab] = useState<
    "rayon" | "metro" | "nisangah"
  >("rayon");
  const [locationSearch, setLocationSearch] = useState("");
  const [loadedTownshipsByDistrict, setLoadedTownshipsByDistrict] = useState<
    Map<string, Township[]>
  >(new Map());
  const [loadingTownships, setLoadingTownships] = useState<Set<string>>(
    new Set(),
  );

  // Separate state for metro stations and landmarks (by ID)
  const [selectedMetroIds, setSelectedMetroIds] = useState<string[]>(
    filter.metroStationIds || [],
  );
  const [selectedLandmarkIds, setSelectedLandmarkIds] = useState<string[]>(
    filter.landmarkIds || [],
  );

  // Initialize metro/landmark IDs from filter when modal opens
  useEffect(() => {
    if (showLocation) {
      setSelectedMetroIds(filter.metroStationIds || []);
      setSelectedLandmarkIds(filter.landmarkIds || []);
    }
  }, [showLocation, filter.metroStationIds, filter.landmarkIds]);

  // Check if selected city is Bakı (only Bakı has Metro and Nişangah)
  const selectedCityName =
    filter.cities && filter.cities.length > 0 ? filter.cities[0] : null;
  const selectedCity = selectedCityName
    ? cities.find((c) => c.name === selectedCityName)
    : null;
  const isBaku = selectedCityName
    ? selectedCityName.toLowerCase() === "bakı" ||
      selectedCityName.toLowerCase() === "baku"
    : false;

  // Reset tab to 'rayon' if non-Bakı city is selected and current tab is metro or nisangah
  useEffect(() => {
    if (!isBaku && (locationTab === "metro" || locationTab === "nisangah")) {
      setLocationTab("rayon");
    }
  }, [isBaku, locationTab]);

  // Load townships for districts that don't have townships yet
  useEffect(() => {
    if (locationTab !== "rayon" || !showLocation) return;

    const loadTownshipsForDistricts = async () => {
      const districtsToLoad = districts.filter((district) => {
        // Check if we already have townships for this district
        const existingTownships = townships.filter(
          (t) => t.districtId === district.id,
        );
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
          const existingIds = new Set(townships.map((t: Township) => t.id));
          const newTownships = districtTownships.filter(
            (t: Township) => !existingIds.has(t.id),
          );
          setTownships([...townships, ...newTownships]);
        } catch (error) {
          console.error(
            `Failed to load townships for district ${district.id}:`,
            error,
          );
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
  }, [
    districts,
    townships,
    locationTab,
    showLocation,
    getTownshipsByDistrict,
    setTownships,
    loadedTownshipsByDistrict,
    loadingTownships,
  ]);

  if (!showLocation) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[160] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header - Fixed */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-xl font-bold text-primary-900">
            {isBaku
              ? t("location.districtMetroLandmark")
              : t("location.district")}
          </h2>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setShowLocation(false);
              setLocationSearch("");
            }}
            className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg"
          >
            ✕
          </Button>
        </div>

        {/* Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Selected locations display */}
          {selectedLocations.length > 0 && (
            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-primary-800 mr-2">
                  {t("location.selected")}:
                </span>
                {selectedLocations.map((location) => (
                  <div
                    key={location}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-900 text-white rounded-lg text-sm font-medium"
                  >
                    <span>{location}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        const updated = selectedLocations.filter(
                          (l) => l !== location,
                        );
                        setSelectedLocations(updated);
                        if (filter.district) {
                          const filterLocations = filter.district
                            .split(", ")
                            .filter((l) => l !== location);
                          setFilter((p) => ({
                            ...p,
                            district:
                              filterLocations.length > 0
                                ? filterLocations.join(", ")
                                : undefined,
                          }));
                        }
                      }}
                      className="ml-1 hover:bg-primary-800 rounded-full p-0.5"
                      aria-label={`Remove ${location}`}
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* City selector and tabs */}
          <div className="mb-4 flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (filter.cities && filter.cities.length > 0) {
                  const selectedCityObjects = cities.filter((c) =>
                    filter.cities.includes(c.name),
                  );
                  setSelectedCities(selectedCityObjects);
                } else {
                  setSelectedCities([]);
                }
                setShowCityModal(true);
              }}
              className="px-4 py-2 rounded-lg border border-gray-300 bg-gray-50 font-semibold flex items-center gap-2 hover:bg-gray-100"
            >
              {t("location.cityLabel")}:{" "}
              {selectedCities.length > 0
                ? selectedCities.length === 1
                  ? selectedCities[0].name
                  : t("location.citiesCount").replace(
                      "{{count}}",
                      String(selectedCities.length),
                    )
                : t("filter.anyCity")}
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Button>
            <div className="flex gap-2 flex-1">
              {(() => {
                // Count districts and townships separately
                const districtNames = districts.map((d) => d.name);
                const townshipNames = townships.map((t) => t.name);

                // Count selected districts (not townships)
                const selectedDistricts = selectedLocations.filter(
                  (loc) =>
                    districtNames.includes(loc) && !townshipNames.includes(loc),
                );

                // Count selected townships (not districts)
                const selectedTownships = selectedLocations.filter((loc) =>
                  townshipNames.includes(loc),
                );

                // Total rayon count = districts + townships
                const rayonCount =
                  selectedDistricts.length + selectedTownships.length;
                // Use IDs for metro and landmarks
                const metroCount = selectedMetroIds.length;
                const nisangahCount = selectedLandmarkIds.length;

                return (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setLocationTab("rayon")}
                      className={`px-4 py-2 rounded-lg border font-semibold ${
                        locationTab === "rayon"
                          ? isBaku
                            ? "bg-primary-900 text-white border-primary-900"
                            : "bg-transparent text-primary-800 border-primary-800"
                          : isBaku
                            ? "bg-white text-primary-800 border-gray-300"
                            : "bg-transparent text-primary-800 border-gray-300"
                      }`}
                    >
                      {t("location.district")}
                      {rayonCount > 0 ? ` (${rayonCount})` : ""}
                    </Button>
                    {/* Only show Metro and Nişangah tabs for Bakı */}
                    {isBaku && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setLocationTab("metro")}
                          className={`px-4 py-2 rounded-lg border font-semibold ${
                            locationTab === "metro"
                              ? "bg-primary-900 text-white border-primary-900"
                              : "bg-white text-primary-800 border-gray-300"
                          }`}
                        >
                          {t("location.metro")}
                          {metroCount > 0 ? ` (${metroCount})` : ""}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setLocationTab("nisangah")}
                          className={`px-4 py-2 rounded-lg border font-semibold ${
                            locationTab === "nisangah"
                              ? "bg-primary-900 text-white border-primary-900"
                              : "bg-white text-primary-800 border-gray-300"
                          }`}
                        >
                          {t("location.landmark")}
                          {nisangahCount > 0 ? ` (${nisangahCount})` : ""}
                        </Button>
                      </>
                    )}
                  </>
                );
              })()}
            </div>
            <Input
              type="text"
              placeholder={(() => {
                const hasAnySelection =
                  selectedLocations.length > 0 ||
                  selectedMetroIds.length > 0 ||
                  selectedLandmarkIds.length > 0;
                if (!hasAnySelection) {
                  return isBaku
                    ? t("location.districtMetroLandmark")
                    : t("location.district");
                }

                // Get selected districts and townships
                const districtNames = districts.map((d) => d.name);
                const townshipNames = townships.map((t) => t.name);

                const selectedDistricts = selectedLocations.filter(
                  (loc) =>
                    districtNames.includes(loc) && !townshipNames.includes(loc),
                );
                const selectedTownships = selectedLocations.filter((loc) =>
                  townshipNames.includes(loc),
                );

                // Get metro station names from IDs
                const selectedMetroNames = selectedMetroIds
                  .map((id) => metroStations.find((m) => m.id === id)?.name)
                  .filter((name): name is string => !!name);

                // Get landmark names from IDs
                const selectedLandmarkNames = selectedLandmarkIds
                  .map((id) => landmarks.find((l) => l.id === id)?.name)
                  .filter((name): name is string => !!name);

                const parts: string[] = [];
                if (
                  selectedDistricts.length > 0 ||
                  selectedTownships.length > 0
                ) {
                  parts.push(
                    [...selectedDistricts, ...selectedTownships].join(", "),
                  );
                }
                if (selectedMetroNames.length > 0) {
                  parts.push(selectedMetroNames.join(", "));
                }
                if (selectedLandmarkNames.length > 0) {
                  parts.push(selectedLandmarkNames.join(", "));
                }

                return parts.length > 0
                  ? parts.join(", ")
                  : isBaku
                    ? t("location.districtMetroLandmark")
                    : t("location.district");
              })()}
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              containerClassName="flex-1"
            />
          </div>

          {/* Content based on active tab */}
          <div className="mb-6">
            {locationTab === "rayon" && (
              <div>
                {(() => {
                  // Separate districts into regions (ending with " r.") and regular districts
                  const regionDistricts = districts.filter((d) =>
                    d.name.endsWith(" r."),
                  );
                  const regularDistricts = districts.filter(
                    (d) => !d.name.endsWith(" r."),
                  );

                  // Build a structure: district/region -> townships
                  const districtGroups: Array<{
                    district: District;
                    townships: Township[];
                    isRegion: boolean;
                  }> = [];

                  // Add region districts with their townships
                  regionDistricts.forEach((region) => {
                    // Get townships from both the main townships array and loaded townships
                    const regionTownshipsFromMain = townships.filter(
                      (t) => t.districtId === region.id,
                    );
                    const regionTownshipsFromLoaded =
                      loadedTownshipsByDistrict.get(region.id) || [];

                    // Combine and deduplicate by id
                    const allRegionTownships = [
                      ...regionTownshipsFromMain,
                      ...regionTownshipsFromLoaded,
                    ];
                    const uniqueRegionTownships = Array.from(
                      new Map(
                        allRegionTownships.map((t) => [t.id, t]),
                      ).values(),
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
                    const districtTownshipsFromMain = townships.filter(
                      (t) => t.districtId === district.id,
                    );
                    const districtTownshipsFromLoaded =
                      loadedTownshipsByDistrict.get(district.id) || [];

                    // Combine and deduplicate by id
                    const allDistrictTownships = [
                      ...districtTownshipsFromMain,
                      ...districtTownshipsFromLoaded,
                    ];
                    const uniqueDistrictTownships = Array.from(
                      new Map(
                        allDistrictTownships.map((t) => [t.id, t]),
                      ).values(),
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
                      const districtMatches = group.district.name
                        .toLowerCase()
                        .includes(searchLower);
                      const townshipMatches = group.townships.some((t) =>
                        t.name.toLowerCase().includes(searchLower),
                      );
                      return districtMatches || townshipMatches;
                    }
                    return true;
                  });

                  // Distribute groups across 4 columns, keeping districts with their townships together
                  const columns: Array<
                    Array<{
                      district: District;
                      townships: Township[];
                      isRegion: boolean;
                    }>
                  > = [[], [], [], []];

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
                                  t.name
                                    .toLowerCase()
                                    .includes(locationSearch.toLowerCase()),
                                )
                              : group.townships;

                            // Check if all townships in this district are selected
                            const allTownshipsSelected =
                              filteredTownships.length > 0 &&
                              filteredTownships.every((t) =>
                                selectedLocations.includes(t.name),
                              );
                            const someTownshipsSelected =
                              filteredTownships.some((t) =>
                                selectedLocations.includes(t.name),
                              );
                            const districtIsSelected =
                              selectedLocations.includes(group.district.name);

                            const handleDistrictHeaderClick = () => {
                              if (
                                allTownshipsSelected ||
                                districtIsSelected
                              ) {
                                const townshipNames =
                                  filteredTownships.map((t) => t.name);
                                setSelectedLocations(
                                  selectedLocations.filter(
                                    (l) =>
                                      l !== group.district.name &&
                                      !townshipNames.includes(l),
                                  ),
                                );
                              } else {
                                const townshipNames =
                                  filteredTownships.map((t) => t.name);
                                const newLocations = [...selectedLocations];

                                if (
                                  !newLocations.includes(group.district.name)
                                ) {
                                  newLocations.push(group.district.name);
                                }

                                townshipNames.forEach((name) => {
                                  if (!newLocations.includes(name)) {
                                    newLocations.push(name);
                                  }
                                });

                                setSelectedLocations(newLocations);
                              }
                            };

                            return (
                              <div
                                key={`group-${group.district.id}-${groupIdx}`}
                                className="mb-4"
                              >
                                {/* District/Region Header with Checkbox */}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={handleDistrictHeaderClick}
                                  className={`mb-2 flex w-full items-center justify-start gap-4 rounded border-b border-gray-200 px-3 py-2 text-left font-semibold text-primary-600 hover:bg-gray-50 ${
                                    allTownshipsSelected || districtIsSelected
                                      ? "bg-primary-50"
                                      : ""
                                  }`}
                                >
                                  <Checkbox
                                    checked={
                                      allTownshipsSelected || districtIsSelected
                                    }
                                    onChange={handleDistrictHeaderClick}
                                    suppressParentClick
                                  />
                                  <span className="min-w-0 flex-1 pl-0.5 text-left">
                                    {group.district.name}
                                  </span>
                                  {someTownshipsSelected &&
                                    !allTownshipsSelected && (
                                      <span className="shrink-0 text-xs text-gray-500">
                                        (
                                        {
                                          filteredTownships.filter((t) =>
                                            selectedLocations.includes(t.name),
                                          ).length
                                        }
                                        /{filteredTownships.length})
                                      </span>
                                    )}
                                </Button>

                                {/* Townships under this district */}
                                {filteredTownships.length > 0 ? (
                                  <div className="flex flex-col gap-1">
                                    {filteredTownships.map((township) => {
                                      const isSelected =
                                        selectedLocations.includes(
                                          township.name,
                                        );
                                      const handleTownshipToggle = () => {
                                        if (isSelected) {
                                          const updated =
                                            selectedLocations.filter(
                                              (l) => l !== township.name,
                                            );
                                          if (
                                            updated.includes(
                                              group.district.name,
                                            )
                                          ) {
                                            setSelectedLocations(
                                              updated.filter(
                                                (l) =>
                                                  l !== group.district.name,
                                              ),
                                            );
                                          } else {
                                            setSelectedLocations(updated);
                                          }
                                        } else {
                                          const updated = [
                                            ...selectedLocations,
                                            township.name,
                                          ];
                                          const allSelected =
                                            filteredTownships.every(
                                              (t) =>
                                                t.id === township.id ||
                                                updated.includes(t.name),
                                            );
                                          if (
                                            allSelected &&
                                            !updated.includes(
                                              group.district.name,
                                            )
                                          ) {
                                            updated.push(group.district.name);
                                          }
                                          setSelectedLocations(updated);
                                        }
                                      };
                                      return (
                                        <Button
                                          key={`township-${township.id}`}
                                          type="button"
                                          variant="outline"
                                          onClick={handleTownshipToggle}
                                          className={`flex w-full items-center justify-start gap-3 rounded border px-3 py-1.5 text-left text-sm ${
                                            isSelected
                                              ? "border-primary-800 text-primary-900 font-semibold bg-primary-50"
                                              : "border-gray-200 text-primary-800 hover:bg-gray-50"
                                          }`}
                                        >
                                          <span className="flex min-w-0 w-full flex-1 items-center gap-3">
                                            <Checkbox
                                              checked={isSelected}
                                              onChange={handleTownshipToggle}
                                              suppressParentClick
                                            />
                                            <span className="min-w-0 text-left">
                                              {township.name}
                                            </span>
                                          </span>
                                        </Button>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  locationSearch &&
                                  group.district.name
                                    .toLowerCase()
                                    .includes(
                                      locationSearch.toLowerCase(),
                                    ) &&
                                  (() => {
                                    const toggleOrphanDistrict = () => {
                                      const sel =
                                        selectedLocations.includes(
                                          group.district.name,
                                        );
                                      if (sel) {
                                        setSelectedLocations(
                                          selectedLocations.filter(
                                            (l) =>
                                              l !== group.district.name,
                                          ),
                                        );
                                      } else {
                                        setSelectedLocations([
                                          ...selectedLocations,
                                          group.district.name,
                                        ]);
                                      }
                                    };
                                    return (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      onClick={toggleOrphanDistrict}
                                      className={`flex w-full items-center justify-start gap-3 rounded border px-3 py-1.5 text-left text-sm ${
                                        selectedLocations.includes(
                                          group.district.name,
                                        )
                                          ? "border-primary-800 text-primary-900 font-semibold bg-primary-50"
                                          : "border-gray-200 text-primary-800 hover:bg-gray-50"
                                      }`}
                                    >
                                      <span className="flex min-w-0 w-full flex-1 items-center gap-3">
                                        <Checkbox
                                          checked={selectedLocations.includes(
                                            group.district.name,
                                          )}
                                          onChange={toggleOrphanDistrict}
                                          suppressParentClick
                                        />
                                        <span className="min-w-0 text-left">
                                          {group.district.name}
                                        </span>
                                      </span>
                                    </Button>
                                    );
                                  })()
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

            {locationTab === "metro" && (
              <div className="grid grid-cols-4 gap-3">
                {metroStations
                  .filter((station) =>
                    locationSearch
                      ? station.name
                          .toLowerCase()
                          .includes(locationSearch.toLowerCase())
                      : true,
                  )
                  .map((station) => {
                    const isSelected = selectedMetroIds.includes(station.id);
                    const toggleMetro = () => {
                      if (isSelected) {
                        setSelectedMetroIds(
                          selectedMetroIds.filter((id) => id !== station.id),
                        );
                      } else {
                        setSelectedMetroIds([...selectedMetroIds, station.id]);
                      }
                    };
                    return (
                      <Button
                        key={station.id}
                        type="button"
                        variant="outline"
                        onClick={toggleMetro}
                        className={`flex w-full items-center justify-start gap-3 rounded-lg border px-3 py-2 text-left ${
                          isSelected
                            ? "border-primary-800 text-primary-900 font-semibold bg-primary-50"
                            : "border-gray-200 text-primary-800"
                        }`}
                      >
                        <span className="flex min-w-0 w-full flex-1 items-center gap-3">
                          <Checkbox
                            checked={isSelected}
                            onChange={toggleMetro}
                            suppressParentClick
                          />
                          <span className="min-w-0 text-left">{station.name}</span>
                        </span>
                      </Button>
                    );
                  })}
              </div>
            )}

            {locationTab === "nisangah" && (
              <div className="grid grid-cols-4 gap-3">
                {landmarks
                  .filter((landmark) =>
                    locationSearch
                      ? landmark.name
                          .toLowerCase()
                          .includes(locationSearch.toLowerCase())
                      : true,
                  )
                  .map((landmark) => {
                    const isSelected = selectedLandmarkIds.includes(
                      landmark.id,
                    );
                    const toggleLandmark = () => {
                      if (isSelected) {
                        setSelectedLandmarkIds(
                          selectedLandmarkIds.filter(
                            (id) => id !== landmark.id,
                          ),
                        );
                      } else {
                        setSelectedLandmarkIds([
                          ...selectedLandmarkIds,
                          landmark.id,
                        ]);
                      }
                    };
                    return (
                      <Button
                        key={landmark.id}
                        type="button"
                        variant="outline"
                        onClick={toggleLandmark}
                        className={`flex w-full items-center justify-start gap-3 rounded-lg border px-3 py-2 text-left ${
                          isSelected
                            ? "border-primary-800 text-primary-900 font-semibold bg-primary-50"
                            : "border-gray-200 text-primary-800"
                        }`}
                      >
                        <span className="flex min-w-0 w-full flex-1 items-center gap-3">
                          <Checkbox
                            checked={isSelected}
                            onChange={toggleLandmark}
                            suppressParentClick
                          />
                          <span className="min-w-0 text-left">{landmark.name}</span>
                        </span>
                      </Button>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        {/* Footer - Fixed */}
        <div className="flex justify-between p-6 border-t border-gray-200 flex-shrink-0">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSelectedLocations([]);
              setSelectedMetroIds([]);
              setSelectedLandmarkIds([]);
              setFilter((p) => ({
                ...p,
                district: undefined,
                metroStationIds: undefined,
                landmarkIds: undefined,
              }));
              setLocationSearch("");
            }}
            className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold"
          >
            Sıfırla
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              // Separate districts/townships (names) from metro/landmarks (IDs)
              const districtNames =
                selectedLocations.length > 0 ? selectedLocations : [];

              setFilter((p) => ({
                ...p,
                district:
                  districtNames.length > 0
                    ? districtNames.join(", ")
                    : undefined,
                metroStationIds:
                  selectedMetroIds.length > 0 ? selectedMetroIds : undefined,
                landmarkIds:
                  selectedLandmarkIds.length > 0
                    ? selectedLandmarkIds
                    : undefined,
              }));
              setShowLocation(false);
              setLocationSearch("");
            }}
            className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg"
          >
            {t("location.addToSearch")}
          </Button>
        </div>
      </div>
    </div>
  );
};
