'use client';

import type { ComplexDetailViewModel } from '../../hooks/useComplexDetail';

interface ComplexPlansSummaryProps {
  detail: ComplexDetailViewModel;
}

export function ComplexPlansSummary({ detail }: ComplexPlansSummaryProps) {
  const {
    complex,
    listings,
    allImages,
    selectedImageIndex,
    setSelectedImageIndex,
    mapView,
    setMapView,
    planFilter,
    setPlanFilter,
    listingFilter,
    setListingFilter,
    showFullDescription,
    setShowFullDescription,
    showPhone,
    planPage,
    setPlanPage,
    listingPage,
    setListingPage,
    selectedPlan,
    setSelectedPlan,
    listingSort,
    setListingSort,
    formatPrice,
    formatPriceWithDecimal,
    getRepairTypeText,
    maskPhoneNumber,
    paginatedPlans,
    planTotalPages,
    paginatedListings,
    listingTotalPages,
    filteredListings,
    getMinPriceForPlanRooms,
    availablePlanRoomTypes,
    availableListingRoomTypes,
    mapUrl,
    satelliteMapUrl,
    descriptionPreview,
    scrollToListings,
    handleContactClick,
    t,
  } = detail;

  if (!complex) return null;

  return (
    <>
      {availablePlanRoomTypes.length > 0 && (
      <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Planlar</h2>
        </div>
        <div className="p-6">
          <div className="flex flex-wrap gap-4">
            {availablePlanRoomTypes.map((rooms) => {
              const minPrice = getMinPriceForPlanRooms(rooms);
              if (!minPrice) return null;
              
              return (
                <div key={rooms} className="flex items-center gap-2">
                  <span className="text-gray-700 font-medium">{rooms} otaqlılar</span>
                  <span className="text-gray-900 font-bold">{formatPrice(minPrice)}AZN-dən</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    )}
    </>
  );
}
