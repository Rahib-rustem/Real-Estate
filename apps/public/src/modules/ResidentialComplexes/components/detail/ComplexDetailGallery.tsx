'use client';

import Image from 'next/image';
import type { ComplexDetailViewModel } from '../../hooks/useComplexDetail';

interface ComplexDetailGalleryProps {
  detail: ComplexDetailViewModel;
}

export function ComplexDetailGallery({ detail }: ComplexDetailGalleryProps) {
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
    <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
        {/* Main Image */}
        <div className="lg:col-span-2 relative">
          <div className="relative w-full h-[500px] bg-gray-100 rounded-lg overflow-hidden">
            {allImages[selectedImageIndex] ? (
              <>
                <Image
                  src={allImages[selectedImageIndex]}
                  alt={`${complex.nameAz || complex.name} ${selectedImageIndex + 1}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  priority={selectedImageIndex === 0}
                />
                {/* Image Navigation */}
                {allImages.length > 1 && (
                  <>
                    <button
                      onClick={() => setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1))}
                      className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setSelectedImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0))}
                      className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </>
                )}
                {/* Image Title */}
                <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-sm">
                  {complex.nameAz || complex.name}
                  {selectedImageIndex > 0 && ` - ${selectedImageIndex + 1}`}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full bg-gradient-to-br from-primary-500 to-primary-600">
                <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
        </div>
      )}
    
            {/* Overlay Info */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-6">
              <div className="flex items-center gap-2 text-white mb-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="text-sm">
                {complex.city && `${complex.city}, `}
                {complex.district && `${complex.district}, `}
                {complex.address}
                </span>
              </div>
              <div className="flex items-center gap-4 text-white text-sm mb-4">
                <span>{t('complexDetail.listingCount')}: {complex.listingCount || listings.length}</span>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (complex.contactPhone) {
                      if (!showPhone) {
                        setShowPhone(true);
                      } else {
                        window.location.href = `tel:${complex.contactPhone}`;
                      }
                    }
                  }}
                  className="px-6 py-2 bg-success-600 text-white rounded-lg hover:bg-success-700 transition-colors font-medium"
                >
                  {t('complexDetail.contact')}
                </button>
                <button
                  onClick={() => {
                    const listingsSection = document.getElementById('listings-section');
                    listingsSection?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                >
                  {t('complexDetail.showListings')}
                </button>
              </div>
            </div>
          </div>
        </div>
    
        {/* Thumbnail Images */}
        <div className="space-y-4">
          {allImages.slice(0, 2).map((image, index) => (
            <button
              key={index}
              onClick={() => setSelectedImageIndex(index)}
              className={`relative w-full h-[240px] bg-gray-100 rounded-lg overflow-hidden ${
                selectedImageIndex === index ? 'ring-2 ring-primary-500' : ''
              }`}
            >
              <Image
                src={image}
                alt={`${complex.name} ${index + 1}`}
                fill
                className="object-cover"
                sizes="33vw"
              />
              {index === 1 && allImages.length > 2 && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <span className="text-white font-medium">Bütün şəkillər</span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
        </div>
  );
}
