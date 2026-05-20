'use client';

import Image from 'next/image';
import type { ComplexDetailViewModel } from '../../hooks/useComplexDetail';

interface ComplexPlanDetailModalProps {
  detail: ComplexDetailViewModel;
}

export function ComplexPlanDetailModal({ detail }: ComplexPlanDetailModalProps) {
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
    setShowPhone,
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
      {selectedPlan && (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedPlan(null)}>
      <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
          <h3 className="text-2xl font-bold text-gray-900">Planlar</h3>
          <button
            onClick={() => setSelectedPlan(null)}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6">
          {/* Left Column - Floor Plan Image */}
          <div>
            {selectedPlan.imageUrl ? (
              <div className="relative">
                <div className="relative w-full" style={{ aspectRatio: '1/1' }}>
                  <Image
                    src={selectedPlan.imageUrl}
                    alt={`${complex.nameAz || complex.name}, mənzilin planı - ${selectedPlan.bedrooms} otaqlı`}
                    fill
                    className="object-contain rounded-lg border border-gray-200"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
              </div>
            ) : (
              <div className="w-full h-96 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center">
                <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            )}
          </div>
    
          {/* Right Column - Plan Details */}
          <div>
            <h4 className="text-2xl font-bold text-gray-900 mb-6">
              {selectedPlan.bedrooms} otaqlılar {(() => {
                const areaMin = typeof selectedPlan.areaMin === 'string' ? parseFloat(selectedPlan.areaMin) : (selectedPlan.areaMin || 0);
                const areaMax = typeof selectedPlan.areaMax === 'string' ? parseFloat(selectedPlan.areaMax) : (selectedPlan.areaMax || 0);
                const area = typeof selectedPlan.area === 'string' ? parseFloat(String(selectedPlan.area)) : (selectedPlan.area || 0);
                
                const areaDisplay = areaMin > 0 && areaMax > 0
                  ? `${areaMin.toFixed(1)} - ${areaMax.toFixed(1)}`
                  : area > 0
                  ? area.toFixed(1)
                  : areaMin > 0
                  ? `${areaMin.toFixed(1)}+`
                  : '0';
                return `${areaDisplay} m²`;
              })()}
            </h4>
    
            <div className="space-y-4 mb-6">
              <div>
                <div className="text-sm text-gray-600 mb-1">Qiymət</div>
                <div className="text-xl font-bold text-gray-900">
                  {formatPriceWithDecimal(selectedPlan.price)} AZN-dən
                </div>
              </div>
              {selectedPlan.pricePerM2 > 0 && (
                <div>
                  <div className="text-sm text-gray-600 mb-1">1 m² üçün qiymət</div>
                  <div className="text-lg font-semibold text-gray-900">
                    {formatPriceWithDecimal(selectedPlan.pricePerM2)} AZN/m²-dən
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm text-gray-600 mb-1">Təmir</div>
                <div className="text-lg font-semibold text-gray-900">
                  {getRepairTypeText(undefined, selectedPlan)}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Sanitar qovşaq</div>
                <div className="text-lg font-semibold text-gray-900">
                  {selectedPlan.bathrooms || '-'}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600 mb-1">Eyvan</div>
                <div className="text-lg font-semibold text-gray-900">
                  {selectedPlan.balcony !== undefined ? selectedPlan.balcony : '-'}
                </div>
              </div>
            </div>
    
            {complex.contactPhone && (
              <button
                onClick={() => {
                  if (!showPhone) {
                    setShowPhone(true);
                  } else {
                    window.location.href = `tel:${complex.contactPhone}`;
                  }
                }}
                className="w-full px-6 py-3 bg-success-600 text-white rounded-lg hover:bg-success-700 transition-colors font-medium flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                {showPhone ? complex.contactPhone : `${t('complexDetail.showPhoneMasked')} ${maskPhoneNumber(complex.contactPhone)}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
      )}
    </>
  );
}
