"use client";

import { useEffect, useState, useRef, Suspense, lazy } from "react";
import { usePathname } from "next/navigation";
import { PropertyCategory } from "@/lib/apartments-shared";
import { getDistrictsByCity, getTownshipsByCity } from "@/shared/libs/api";
import { useUrlSync, useLocations } from "../hooks";
import { useI18n } from "@/shared/contexts/I18nContext";
import {
  useHomeFilters,
  useHomeUI,
  useHomeListings,
  useHomeEffects,
} from "../hooks/home";
import { FilterBar, FilterModalsContainer } from "../components/home";
import {
  ResidentialComplexes,
  AgencyListings,
} from "@/modules/homepage/components";
import { FilterChips } from "../components";
import { QuickCategoryButtons } from "../components/QuickCategoryButtons";
import { VIPSectionProvider } from "../contexts/VIPSectionContext";

// Lazy load heavy components for better initial load performance (bina.az style)
const PremiumListings = lazy(() =>
  import("@/modules/homepage/components").then((mod) => ({
    default: mod.PremiumListings,
  })),
);
const FilteredVIPSection = lazy(() =>
  import("../components").then((mod) => ({ default: mod.FilteredVIPSection })),
);
const FilteredRegularSection = lazy(() =>
  import("../components").then((mod) => ({
    default: mod.FilteredRegularSection,
  })),
);
const MapSearchView = lazy(() => import("../components/map/MapSearchView"));

export default function HomeView() {
  const { t } = useI18n();
  const pathname = usePathname();

  // Refs for effects
  const isInitialFilterSetRef = useRef(false);
  const isModalClosingRef = useRef(false);

  // Custom hooks - each handles one concern
  const filterState = useHomeFilters();
  const uiState = useHomeUI();
  const listingsState = useHomeListings(
    filterState.filter,
    filterState.listingTypeFilter,
    filterState.hasFilters,
  );

  // Location hook (load first to get metro/landmarks for URL sync)
  const {
    districts: locationDistricts,
    setDistricts: setLocationDistricts,
    townships: locationTownships,
    setTownships: setLocationTownships,
    cities,
    selectedCities,
    setSelectedCities,
    bakuCityId: locationBakuCityId,
    metroStations,
    landmarks,
  } = useLocations(filterState.filter, filterState.setFilter, false, pathname);

  // URL sync hook (needs metro/landmarks for pathname building/parsing)
  const { urlParsed, updateUrl, setIsClosingModal } = useUrlSync(
    filterState.filter,
    filterState.setFilter,
    filterState.listingTypeFilter,
    filterState.setListingTypeFilter,
    isInitialFilterSetRef,
    uiState.showFilters, // Pass showFilters state to prevent URL updates when modal is open
    metroStations,
    landmarks,
    uiState.viewMode,
    uiState.setViewMode,
  );

  // Location state (synced from useLocations hook)
  const [districts, setDistricts] = useState<any[]>([]);
  const [townships, setTownships] = useState<any[]>([]);
  const [bakuCityId, setBakuCityId] = useState<string>("");

  // Sync location state from useLocations hook
  useEffect(() => {
    setDistricts(locationDistricts);
    setTownships(locationTownships);
    setBakuCityId(locationBakuCityId);
  }, [locationDistricts, locationTownships, locationBakuCityId]);

  // Complex effects orchestration
  useHomeEffects(
    filterState.filter,
    filterState.listingTypeFilter,
    listingsState.loadListings,
    urlParsed,
    listingsState.listingsLoadedRef,
    isModalClosingRef,
  );

  // Event handlers
  const handleLocationClick = async () => {
    const hasCity =
      filterState.filter.cities && filterState.filter.cities.length > 0;

    if (hasCity) {
      const selectedCityName = filterState.filter.cities[0];
      const selectedCityObj = cities.find((c) => c.name === selectedCityName);

      if (selectedCityObj) {
        try {
          const cityDistricts = await getDistrictsByCity(selectedCityObj.id);
          const cityTownships = await getTownshipsByCity(selectedCityObj.id);

          if (cityDistricts.length > 0 || cityTownships.length > 0) {
            setBakuCityId(selectedCityObj.id);
            setDistricts(cityDistricts);
            setTownships(cityTownships);
            uiState.setShowLocation(true);
            uiState.setLocationTab("rayon");
            uiState.setSelectedLocations(
              filterState.filter.district
                ? filterState.filter.district.split(", ")
                : [],
            );
          }
        } catch (err) {
          console.error("Failed to check city locations:", err);
        }
      }
    }
  };

  return (
    <VIPSectionProvider>
      <div className="bg-warm min-h-full">
        <FilterBar
          filter={filterState.filter}
          listingTypeFilter={filterState.listingTypeFilter}
          setFilter={filterState.setFilter}
          setListingTypeFilter={filterState.setListingTypeFilter}
          showListingType={uiState.showListingType}
          setShowListingType={uiState.setShowListingType}
          showCategory={uiState.showCategory}
          setShowCategory={uiState.setShowCategory}
          showRooms={uiState.showRooms}
          setShowRooms={uiState.setShowRooms}
          showPrice={uiState.showPrice}
          setShowPrice={uiState.setShowPrice}
          updateUrl={updateUrl}
          onLocationClick={handleLocationClick}
          onFiltersClick={() => uiState.setShowFilters(true)}
          viewMode={uiState.viewMode}
          onViewModeChange={uiState.setViewMode}
          filterCount={(() => {
            if (!filterState.hasFilters) return 0;
            let count = 0;
            const uuidPattern =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (
              filterState.filter.cities &&
              filterState.filter.cities.length > 0 &&
              filterState.filter.cities.some((c) => !uuidPattern.test(c))
            )
              count++;
            if (filterState.filter.district) count++;
            if (filterState.filter.metroStationIds?.length) count++;
            if (filterState.filter.landmarkIds?.length) count++;
            if (
              filterState.filter.minPrice !== undefined ||
              filterState.filter.maxPrice !== undefined
            )
              count++;
            if (filterState.filter.rooms && filterState.filter.rooms.length > 0)
              count++;

            // Count any specific category selection (not null/default "Mənzil")
            if (
              filterState.filter.propertyCategory !== null &&
              filterState.filter.propertyCategory !== undefined
            )
              count++;
            if (filterState.filter.commercialType) count++;
            if (filterState.filter.hasTitleDeed) count++;
            if (filterState.filter.hasMortgage) count++;
            if (
              filterState.filter.renovation &&
              filterState.filter.renovation !== "any"
            )
              count++;
            if (filterState.filter.onlyDevelopers) count++;
            return count;
          })()}
        />

        {uiState.viewMode === "map" ? (
          <Suspense
            fallback={
              <div className="flex h-[calc(100vh-120px)] items-center justify-center bg-gray-100">
                <div className="text-sm text-gray-400">{t("map.loading")}</div>
              </div>
            }
          >
            <MapSearchView
              filter={filterState.filter}
              setFilter={filterState.setFilter}
              listingTypeFilter={filterState.listingTypeFilter}
              updateUrl={updateUrl}
            />
          </Suspense>
        ) : (
          <>
            {/* Quick Category Buttons - only on home page */}
            {pathname === "/" && (
              <QuickCategoryButtons
                currentCategory={filterState.filter.propertyCategory}
                currentBuildingType={filterState.filter.buildingType}
                currentCommercialType={filterState.filter.commercialType}
                currentCity={
                  filterState.filter.cities &&
                  filterState.filter.cities.length > 0
                    ? filterState.filter.cities[0]
                    : undefined
                }
              />
            )}

            {/* Filter Chips */}
            <FilterChips
              filter={filterState.filter}
              setFilter={filterState.setFilter}
              selectedCities={selectedCities}
              setSelectedCities={setSelectedCities}
              showLocation={uiState.showLocation}
              setShowLocation={uiState.setShowLocation}
              setSelectedLocations={uiState.setSelectedLocations}
              listingsLoadedRef={listingsState.listingsLoadedRef}
              loadListings={listingsState.loadListings}
              updateUrl={updateUrl}
              listingTypeFilter={filterState.listingTypeFilter}
              metroStations={metroStations}
              landmarks={landmarks}
            />

            {/* Homepage Sections - Show only on home page (/) when no filters are active */}
            {/* bina.az style: Homepage shows ONLY Premium/FEATURED listings (not VIP, not Featured, not regular) */}
            {pathname === "/" && !filterState.hasFilters && (
              <>
                <ResidentialComplexes />
                <AgencyListings />
                <Suspense fallback={null}>
                  <PremiumListings />
                </Suspense>
              </>
            )}

            {/* Filtered Sections - Show when filters are active (category, price, etc.) */}
            {/* bina.az style: One "VIP Elanlar" section with VIP+Premium mixed, then "Elanlar" section */}
            {filterState.hasFilters && (
              <>
                <Suspense fallback={null}>
                  <FilteredVIPSection
                    filter={filterState.filter}
                    listingTypeFilter={filterState.listingTypeFilter}
                  />
                </Suspense>
                <Suspense fallback={null}>
                  <FilteredRegularSection
                    filter={filterState.filter}
                    listingTypeFilter={filterState.listingTypeFilter}
                  />
                </Suspense>
              </>
            )}
          </>
        )}

        <FilterModalsContainer
          filter={filterState.filter}
          setFilter={filterState.setFilter}
          listingTypeFilter={filterState.listingTypeFilter}
          setListingTypeFilter={filterState.setListingTypeFilter}
          showLocation={uiState.showLocation}
          setShowLocation={uiState.setShowLocation}
          showCityModal={uiState.showCityModal}
          setShowCityModal={uiState.setShowCityModal}
          showFilters={uiState.showFilters}
          setShowFilters={uiState.setShowFilters}
          locationTab={uiState.locationTab}
          setLocationTab={uiState.setLocationTab}
          selectedLocations={uiState.selectedLocations}
          setSelectedLocations={uiState.setSelectedLocations}
          districts={districts}
          setDistricts={setDistricts}
          townships={townships}
          setTownships={setTownships}
          bakuCityId={bakuCityId}
          setBakuCityId={setBakuCityId}
          cities={cities}
          selectedCities={selectedCities}
          setSelectedCities={setSelectedCities}
          metroStations={metroStations}
          landmarks={landmarks}
          isModalClosingRef={isModalClosingRef}
          setIsClosingModal={setIsClosingModal}
          updateUrl={updateUrl}
          loadListings={listingsState.loadListings}
          totalCount={listingsState.totalCount}
          loading={listingsState.loading}
        />
      </div>
    </VIPSectionProvider>
  );
}
