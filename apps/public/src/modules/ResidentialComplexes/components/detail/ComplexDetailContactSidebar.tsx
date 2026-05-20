'use client';

import Image from 'next/image';
import type { ComplexDetailViewModel } from '../../hooks/useComplexDetail';

interface ComplexDetailContactSidebarProps {
  detail: ComplexDetailViewModel;
}

export function ComplexDetailContactSidebar({ detail }: ComplexDetailContactSidebarProps) {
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
    <div className="lg:col-span-1">
      <div className="bg-white rounded-lg shadow-sm p-6 sticky top-8">
          {complex.logoUrl && (
            <div className="mb-4">
              <Image
                src={complex.logoUrl}
                alt={complex.name}
                width={160}
                height={64}
                className="h-16 w-auto object-contain"
              />
    </div>
          )}
          
          <h3 className="text-xl font-bold text-gray-900 mb-4">{complex.nameAz || complex.name}</h3>
          
          <div className="space-y-3 mb-6">
            {listings.length > 0 && (() => {
              const areas = listings
                .map((l) => {
                  const area = l.propertyDetails?.area || 0;
                  return typeof area === 'string' ? parseFloat(area) : area;
                })
                .filter((a) => !isNaN(a) && a > 0);
              const minArea = areas.length > 0 ? Math.min(...areas) : 0;
              const maxArea = areas.length > 0 ? Math.max(...areas) : 0;
              
              return minArea > 0 ? (
                <div>
                  <div className="text-sm text-gray-600 mb-1">Sahə (m²)</div>
                  <div className="text-lg font-semibold text-gray-900">
                    {minArea.toFixed(2)} - {maxArea.toFixed(2)}
                  </div>
                </div>
              ) : null;
            })()}
            {complex.priceRangeMin && (
              <div>
                <div className="text-sm text-gray-600 mb-1">Qiymət</div>
                <div className="text-lg font-semibold text-primary-600">
                  {formatPrice(complex.priceRangeMin)} AZN-dən
                </div>
              </div>
            )}
            {complex.completionYear && (
    <div>
                <div className="text-sm text-gray-600 mb-1">{t('complexDetail.completionDate')}</div>
                <div className="text-lg font-semibold text-gray-900">{complex.completionYear}</div>
              </div>
            )}
          </div>
    
          {complex.workingHours && (
            <div className="mb-6">
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                İş saatları
              </h4>
              <div className="text-sm text-gray-700 space-y-1">
                <p>Bazar ertəsi - Cümə: {complex.workingHours}</p>
                <p>Şənbə - Bazar: 10:00 - 17:00</p>
              </div>
            </div>
          )}
    
          {complex.address && (
            <div className="mb-6">
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Ünvan
              </h4>
              <p className="text-sm text-gray-700">
                {complex.city && `${complex.city}, `}
                {complex.district && `${complex.district}, `}
                {complex.address}
              </p>
            </div>
          )}
    
          {complex.contactPhone && (
            <button
              onClick={() => {
                if (!showPhone) {
                  setShowPhone(true);
                } else {
                  window.location.href = `tel:${complex.contactPhone}`;
                }
              }}
              className="w-full px-4 py-3 bg-success-600 text-white rounded-lg hover:bg-success-700 transition-colors font-medium flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              {showPhone ? complex.contactPhone : `${t('complexDetail.showPhoneMasked')} ${maskPhoneNumber(complex.contactPhone)}`}
            </button>
          )}
      </div>
    </div>
  );
}
