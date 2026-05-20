'use client';

import { Select } from '@/design-system';
import { ListingCard } from '@/shared/components/listings';
import type { ComplexDetailViewModel } from '../../hooks/useComplexDetail';

interface ComplexDetailListingsSectionProps {
  detail: ComplexDetailViewModel;
}

export function ComplexDetailListingsSection({ detail }: ComplexDetailListingsSectionProps) {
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
        <div id="listings-section">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-primary-900">
                {complex.nameAz || complex.name} YK üzrə elanlar
              </h2>
              <p className="text-sm text-gray-600 mt-1">{t('complexDetail.activeListings')}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-gray-700 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                Elan sayı: {filteredListings.length}
              </span>
              <Select
                value={listingSort}
                onChange={(e) => {
                  setListingSort(e.target.value);
                  setListingPage(1);
                }}
                options={[
                  { value: 'date', label: t('complexDetail.sortByDate') },
                  { value: 'area_asc', label: t('complexDetail.sortByArea') },
                  { value: 'price_asc', label: 'qiymət üzrə (ucuzdan bahaya)' },
                  { value: 'price_desc', label: 'qiymət üzrə (bahadan ucuza)' },
                ]}
              />
            </div>
          </div>
    
          {/* Filter Buttons */}
          <div className="flex flex-wrap gap-2 mb-6">
            <button
              onClick={() => {
                setListingFilter('all');
                setListingPage(1);
              }}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                listingFilter === 'all'
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
              }`}
            >
              Hamısı
            </button>
            {availableListingRoomTypes.map((rooms) => (
              <button
                key={rooms}
                onClick={() => {
                  setListingFilter(rooms.toString() as any);
                  setListingPage(1);
                }}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  listingFilter === rooms.toString()
                    ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
                }`}
              >
                {rooms} otaqlılar
              </button>
            ))}
          </div>
    
          {paginatedListings.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {paginatedListings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
    
              {/* Pagination */}
              {listingTotalPages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  <button
                    onClick={() => setListingPage((p) => Math.max(1, p - 1))}
                    disabled={listingPage === 1}
                    className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  {Array.from({ length: listingTotalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setListingPage(page)}
                      className={`px-3 py-2 border rounded-lg ${
                        listingPage === page
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setListingPage((p) => Math.min(listingTotalPages, p + 1))}
                    disabled={listingPage === listingTotalPages}
                    className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 text-gray-500">
              Bu filtr üçün elan tapılmadı
            </div>
          )}
        </div>
  );
}
