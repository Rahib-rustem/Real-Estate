'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { ListingResponse, ListingType, PropertyCategory, ListingStatus } from '@/lib/apartments-shared';
import { getListings, getCurrentUser } from '@/shared/libs/api';
import { PromoteButton } from './PromoteButton';
import { getPromotionDisplay } from '@apartments/shared';

const PromotionModal = dynamic(() => import('../modals/PromotionModal').then(mod => mod.PromotionModal), {
  ssr: false,
});

const MapModal = dynamic(() => import('../modals/MapModal').then(mod => mod.MapModal), {
  ssr: false,
});

interface ListingDetailProps {
  listing: ListingResponse;
}

// Helper function to format price with spaces
const formatPrice = (price: number): string => {
  return Math.round(price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';
};

// Helper to get property category translation key
const getCategoryKey = (category?: PropertyCategory, commercialType?: string): string => {
  if (category === PropertyCategory.COMMERCIAL) {
    if (commercialType === 'garage') return 'filter.garage';
    if (commercialType === 'object') return 'filter.object';
    return 'filter.office';
  }
  const keys: Record<string, string> = {
    [PropertyCategory.APARTMENTS]: 'filter.apartment',
    [PropertyCategory.HOUSES]: 'filter.houseGarden',
    [PropertyCategory.NEW_CONSTRUCTION]: 'filter.newConstruction',
    [PropertyCategory.LAND]: 'filter.land',
  };
  return keys[category || ''] || 'filter.apartment';
};

// Helper function to format date (converts to local timezone)
const formatDate = (date: Date | string, t: (key: string) => string): string => {
  // Ensure we have a Date object and convert to local timezone
  const listingDate = typeof date === 'string' ? new Date(date) : date;

  // Get current date in local timezone
  const now = new Date();

  // Create date objects for comparison (local timezone)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const listingDay = new Date(
    listingDate.getFullYear(),
    listingDate.getMonth(),
    listingDate.getDate()
  );

  // Check if the listing was updated today (in local timezone)
  if (listingDay.getTime() === today.getTime()) {
    const hours = listingDate.getHours().toString().padStart(2, '0');
    const minutes = listingDate.getMinutes().toString().padStart(2, '0');
    return t('listingDetail.updatedToday').replace('{{time}}', `${hours}:${minutes}`);
  }
  const day = listingDate.getDate().toString().padStart(2, '0');
  const month = (listingDate.getMonth() + 1).toString().padStart(2, '0');
  const year = listingDate.getFullYear();
  return `${day}.${month}.${year}`;
};

export function ListingDetail({ listing }: ListingDetailProps) {
  const { t } = useI18n();
  const [ownerListingCount, setOwnerListingCount] = useState<number | null>(null);
  const [showPhone, setShowPhone] = useState(false);
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [currentListing] = useState<ListingResponse>(listing);
  const [promotionModalType, setPromotionModalType] = useState<string | null>(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const countsFetchedRef = useRef<string | null>(null); // Track which ownerId we've fetched for
  const currentUser = getCurrentUser();
  const isMyListing = currentUser && currentUser.id === currentListing.ownerId;

  const images = currentListing.media?.filter((m) => m.type === 'image') || [];
  const initialPrimaryIndex = images.findIndex((m) => m.isPrimary);
  const [currentImageIndex, setCurrentImageIndex] = useState(
    initialPrimaryIndex >= 0 ? initialPrimaryIndex : 0
  );
  const currentImage = images[currentImageIndex];

  // Determine listing type (memoize to prevent unnecessary re-renders)
  const isFromComplex = Boolean(currentListing.residentialComplex?.id);
  const isAgentListing = currentListing.ownerType === 'agent' && currentListing.owner?.userType === 'agent';
  const isOwnerListing = currentListing.ownerType === 'owner' || !currentListing.ownerType;
  const hasAgency = isAgentListing && currentListing.owner?.agencyId;
  
  // Memoize ownerId and agencyId to prevent unnecessary effect re-runs
  const ownerId = currentListing.ownerId;
  const agencyId = currentListing.owner?.agencyId;
  
  const propertyDetails = currentListing.propertyDetails || {};
  const formattedPrice = formatPrice(currentListing.price);

  // Note: View count is incremented server-side in the page component
  // We don't increment on client-side to avoid duplicate increments
  // The listing data is already fresh from the server with the incremented count

  // Fetch listing counts for owner/agent/agency
  useEffect(() => {
    // Only fetch if we have an ownerId
    if (!ownerId) {
      setLoadingCounts(false);
      return;
    }

    // Prevent duplicate calls - only fetch once per ownerId
    if (countsFetchedRef.current === ownerId) {
      return;
    }

    const fetchCounts = async () => {
      // Mark as fetched immediately to prevent duplicate calls
      countsFetchedRef.current = ownerId;
      
      setLoadingCounts(true);
      try {
        // Fetch owner's listing count (only published listings)
        const response = await getListings({ 
          ownerId: ownerId, 
          status: ListingStatus.PUBLISHED,
          page: 1, 
          limit: 100 
        });
        setOwnerListingCount(response.data.length);

      } catch (error) {
        console.error('Error fetching listing counts:', error);
        countsFetchedRef.current = null; // Reset on error so it can retry
      } finally {
        setLoadingCounts(false);
      }
    };

    fetchCounts();
  }, [ownerId, agencyId, hasAgency]);

  const goToNext = () => {
    if (images.length > 0) {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }
  };

  const goToPrevious = () => {
    if (images.length > 0) {
      setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  const goToImage = (index: number) => {
    setCurrentImageIndex(index);
  };

  // Get listing type text
  const listingTypeText =
    currentListing.listingType === ListingType.SALE ? t('listings.sale') : t('listings.rent');
  
  // Build breadcrumb category text
  const roomsPart = propertyDetails.roomCount ? t('filter.roomsWithCount').replace('{{count}}', String(propertyDetails.roomCount)) : '';
  const categoryText = currentListing.propertyCategory === PropertyCategory.HOUSES
    ? `${roomsPart} ${t('filter.houseGarden')}`.trim()
    : currentListing.propertyCategory === PropertyCategory.NEW_CONSTRUCTION
    ? `${roomsPart} ${t('filter.newConstruction')}`.trim()
    : currentListing.propertyCategory === PropertyCategory.APARTMENTS
    ? `${roomsPart} ${t('filter.oldConstruction')}`.trim()
    : `${roomsPart} ${t(getCategoryKey(currentListing.propertyCategory, (propertyDetails as any).commercialType))}`.trim();

  // Build title (safe: address may be null for removed/invalid listings)
  const titleText =
    currentListing.listingType === ListingType.SALE
      ? t('listingDetail.titleForSale')
      : t('listingDetail.titleForRent');
  const districtPart = currentListing.address?.district ? `, ${currentListing.address.district}` : '';
  const title = `${titleText} ${categoryText} ${propertyDetails.area ? propertyDetails.area + ' m²' : ''}${districtPart}`.trim();

  // Get contact phone
  const contactPhone = propertyDetails.contactPhone || currentListing.owner?.mobileNumber || '';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Breadcrumbs */}
        <div className="text-body-sm text-gray-600 mb-4">
          <span>{listingTypeText}</span>
          {categoryText && (
            <>
              <span className="mx-2">•</span>
              <span>{categoryText}</span>
            </>
          )}
        </div>

        {/* Title and Actions */}
        <div className="flex items-start justify-between mb-6">
          <h1 className="text-h2 font-bold text-gray-900 flex-1">{title}</h1>
          <div className="flex items-center gap-4 ml-4">
            {/* Show Promote Button if user owns this listing */}
            {isMyListing && currentListing.status === ListingStatus.PUBLISHED && (
              <PromoteButton listingId={currentListing.id} size="md" />
            )}
            <Button variant="link" className="text-gray-600 hover:text-primary-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              <span className="text-body-sm">{t('listingDetail.saveToFavorites')}</span>
            </Button>
            <Button variant="link" className="text-gray-600 hover:text-primary-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
              </svg>
              <span className="text-body-sm">{t('listingDetail.report')}</span>
            </Button>
        </div>
      </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Content */}
          <div className="md:col-span-2 space-y-6">
            {/* Image Gallery */}
            <div className="bg-white rounded-lg overflow-hidden shadow-sm">
              {currentImage ? (
                <div className="relative w-full h-96 md:h-[500px] bg-gray-100 group">
                  <Image
                    src={currentImage.url}
                    alt={title}
                    fill
                    className="object-cover"
                    priority
                  />
                  {images.length > 1 && (
                    <>
                      <button
                        onClick={goToPrevious}
                        className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-800 rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                      <button
                        onClick={goToNext}
                        className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-800 rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-4 py-2 rounded-full text-sm">
                        {currentImageIndex + 1} / {images.length}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="relative w-full h-96 md:h-[500px] bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                  <svg className="w-32 h-32 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}

              {images.length > 1 && (
                <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2 p-4 bg-gray-50">
                  {images.slice(0, 9).map((media, index) => (
                    <button
                      key={media.id}
                      onClick={() => goToImage(index)}
                      type="button"
                      className={`relative w-full aspect-square rounded-lg overflow-hidden border-2 ${
                        currentImageIndex === index
                          ? 'border-primary-600 opacity-100'
                          : 'border-transparent hover:opacity-75 opacity-70'
                      }`}
                    >
                      {media.url ? (
                        <Image src={media.url} alt={`${t('listingDetail.imageAlt')} ${index + 1}`} fill className="object-cover" sizes="80px" />
                      ) : (
                        <div className="absolute inset-0 bg-gray-200" />
                      )}
                    </button>
                  ))}
                  {images.length > 9 && (
                    <div className="relative w-full aspect-square rounded-lg overflow-hidden border-2 border-transparent bg-gray-200 flex items-center justify-center text-sm text-gray-600">
                      +{images.length - 9} {t('listingDetail.morePhotos')}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between text-sm text-gray-600">
              <span>{t('listingDetail.viewCount')}: {currentListing.viewCount?.toLocaleString('az-AZ') || '0'}</span>
              <span>{t('listingDetail.updated')}: {formatDate(currentListing.updatedAt, t)}</span>
            </div>

            {/* Property Details Table */}
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <table className="w-full">
                <tbody className="divide-y divide-gray-200">
                  <tr>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 w-1/3">{t('listingDetail.category')}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {t(getCategoryKey(currentListing.propertyCategory, (propertyDetails as any).commercialType))}
                    </td>
                  </tr>
                  {currentListing.propertyCategory === PropertyCategory.HOUSES && propertyDetails.landAreaSot && (
                    <tr>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{t('listingDetail.landArea')}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{propertyDetails.landAreaSot} sot</td>
                    </tr>
                  )}
                  {(currentListing.propertyCategory === PropertyCategory.APARTMENTS || 
                    currentListing.propertyCategory === PropertyCategory.NEW_CONSTRUCTION) && 
                    propertyDetails.floor && propertyDetails.totalFloors && (
                    <tr>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{t('listingDetail.floor')}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {propertyDetails.floor} / {propertyDetails.totalFloors}
                      </td>
                    </tr>
                  )}
                  {propertyDetails.hasTitleDeed !== undefined && (
                    <tr>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{t('listingDetail.titleDeed')}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{propertyDetails.hasTitleDeed ? t('listingDetail.hasYes') : t('listingDetail.hasNo')}</td>
                    </tr>
                  )}
                  {propertyDetails.area && (
                    <tr>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{t('listingDetail.area')}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{propertyDetails.area} m²</td>
                    </tr>
                  )}
                  {propertyDetails.roomCount && (
                    <tr>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{t('listingDetail.roomCount')}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{propertyDetails.roomCount}</td>
                    </tr>
                  )}
                  {currentListing.listingType === ListingType.SALE && propertyDetails.hasMortgage !== undefined && (
                    <tr>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{t('listingDetail.mortgage')}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{propertyDetails.hasMortgage ? t('listingDetail.hasYes') : t('listingDetail.hasNo')}</td>
                    </tr>
                  )}
                  {propertyDetails.renovationStatus && (
                    <tr>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{t('listingDetail.renovation')}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {propertyDetails.renovationStatus === 'renovated' ? t('listingDetail.hasYes') : t('listingDetail.hasNo')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Description */}
            {currentListing.description && (
              <div className="bg-white rounded-lg shadow-sm p-6 md:p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">{t('listingDetail.description')}</h2>
              <div className="prose max-w-none text-gray-700 leading-relaxed">
                  <p className="whitespace-pre-wrap">{currentListing.description || propertyDetails.additionalInfo}</p>
                </div>
              </div>
            )}

            {/* Location */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-2 flex-1">
                  <svg className="w-5 h-5 text-gray-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <div className="flex-1">
                    {/* Full address display: "Qara Qarayev prospekti" (safe: address may be null) */}
                    {currentListing.address?.street ? (
                      <span className="text-base font-medium text-gray-900 block">
                        {currentListing.address.street}
                      </span>
                    ) : (
                      <span className="text-base font-medium text-gray-900 block">
                        {currentListing.address?.district || currentListing.address?.city || '—'}
                      </span>
                    )}
                    {/* City and district below */}
                    {(currentListing.address?.city || currentListing.address?.district) && (
                      <span className="text-sm text-gray-600 mt-1 block">
                        {currentListing.address?.city}
                        {currentListing.address?.district && currentListing.address.district !== currentListing.address?.city && `, ${currentListing.address.district}`}
                      </span>
                    )}
                  </div>
                </div>
                {/* Map button - show if coordinates exist */}
                {currentListing.address?.lat && currentListing.address?.lng ? (
                  <button
                    onClick={() => setShowMapModal(true)}
                    className="text-body-sm text-primary-600 hover:text-primary-700 font-medium whitespace-nowrap ml-4 flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {t('map.viewOnMap')}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      const addressStr = `${currentListing.address?.street || ''}, ${currentListing.address?.city || ''}, ${currentListing.address?.district || ''}`.trim();
                      if (addressStr) {
                        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressStr)}`, '_blank');
                      }
                    }}
                    className="text-body-sm text-primary-600 hover:text-primary-700 font-medium whitespace-nowrap ml-4"
                  >
                    {t('map.viewOnMap')}
                  </button>
                )}
              </div>
              <div className="mt-3 flex gap-2 flex-wrap">
                {currentListing.address?.city && (
                  <span className="px-3 py-1 bg-gray-100 text-gray-700 text-body-xs rounded-full">
                    {currentListing.address.city}
                  </span>
                )}
                {currentListing.address?.district && currentListing.address.district !== currentListing.address?.city && (
                  <span className="px-3 py-1 bg-gray-100 text-gray-700 text-body-xs rounded-full">
                    {currentListing.address.district}
                  </span>
                )}
              </div>
            </div>

            {/* Listing Number */}
            <div className="text-sm text-gray-500">
              {t('listingDetail.listingNumber')}: {currentListing.id.slice(0, 7)}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 space-y-6">
              {/* Price Card */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="mb-6">
                  <div className="text-3xl font-bold text-gray-900 mb-2">{formattedPrice}</div>
                  {currentListing.listingType === ListingType.RENT && propertyDetails.rentalType && (
                    <div className="text-sm text-gray-600">
                      {propertyDetails.rentalType === 'daily' ? t('listingDetail.daily') : t('listingDetail.monthly')}
                    </div>
                  )}
                  {currentListing.listingType === ListingType.SALE && propertyDetails.area && (
                    <div className="text-sm text-gray-600">
                      ₼{Math.round(currentListing.price / propertyDetails.area).toLocaleString()}/m²
                  </div>
                  )}
                </div>

                {/* Status Indicators */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {propertyDetails.hasTitleDeed && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-success-50 text-success-700 text-body-sm rounded-full">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      {t('listingDetail.hasTitleDeed')}
                    </span>
                  )}
                  {currentListing.listingType === ListingType.SALE && propertyDetails.hasMortgage && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-primary-50 text-primary-700 text-body-sm rounded-full">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      {t('listingDetail.hasMortgage')}
                    </span>
                  )}
                  {propertyDetails.renovationStatus === 'renovated' && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-success-50 text-success-700 text-body-sm rounded-full">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" />
                  </svg>
                      {t('listingDetail.renovated')}
                    </span>
                  )}
                </div>

                {currentListing.listingType === ListingType.SALE && (
                  <Button variant="danger" fullWidth className="mb-3">
                    {t('listingDetail.mortgageButton')}
                  </Button>
                )}

                {/* Owner/Agent/Agency/Complex Info */}
                {isFromComplex ? (
                  // Residential complex listing (bina.az style: kompleks name + label + link to kompleks page)
                  <div className="mb-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                        {currentListing.residentialComplex?.logoUrl ? (
                          <Image
                            src={currentListing.residentialComplex.logoUrl}
                            alt=""
                            width={40}
                            height={40}
                            className="object-cover w-full h-full"
                          />
                        ) : (
                          <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                          </svg>
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          {currentListing.residentialComplex?.nameAz || currentListing.residentialComplex?.name || t('listingDetail.residentialComplex')}
                        </div>
                        <div className="text-sm text-gray-600">{t('listingDetail.residentialComplex')}</div>
                      </div>
                    </div>
                    <Button
                      href={`/complexes/${currentListing.residentialComplex?.id}`}
                      variant="primary"
                      fullWidth
                    >
                      {t('listingDetail.goToComplex')}
                    </Button>
                  </div>
                ) : isOwnerListing ? (
                  // Owner Listing
                  <div className="mb-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          {propertyDetails.contactName || 
                           (currentListing.owner?.profileData?.firstName 
                             ? `${currentListing.owner.profileData.firstName} ${currentListing.owner?.profileData?.lastName || ''}`.trim()
                             : currentListing.owner?.mobileNumber || t('listingDetail.ownerDefault'))}
                        </div>
                        <div className="text-sm text-gray-600">{t('listingDetail.owner')}</div>
                      </div>
                    </div>
                    <Button
                      variant="success"
                      fullWidth
                      onClick={() => setShowPhone(!showPhone)}
                    >
                      {t('listingDetail.showPhone')}
                    </Button>
                    {showPhone && contactPhone && (
                      <div className="mt-2 text-center text-lg font-medium text-gray-900">
                        {contactPhone}
                      </div>
                    )}

                    {/* Owner Profile Link - Only show if more than 1 listing */}
                    {loadingCounts && (
                      <div className="mt-6 pt-6 border-t border-gray-200">
                        <div className="h-4 w-40 bg-gray-200 rounded animate-pulse mb-2"></div>
                        <div className="h-4 w-56 bg-gray-200 rounded animate-pulse"></div>
                      </div>
                    )}
                    {ownerListingCount !== null && ownerListingCount > 1 && (
                      <div className="mt-6 pt-6 border-t border-gray-200">
                        <div className="mb-2">
                          <div className="font-bold text-gray-900 text-base">
                            {propertyDetails.contactName || 
                             (currentListing.owner?.profileData?.firstName 
                               ? `${currentListing.owner.profileData.firstName} ${currentListing.owner?.profileData?.lastName || ''}`.trim()
                               : currentListing.owner?.mobileNumber || t('listingDetail.owner'))}
                          </div>
                        </div>
                        <Link
                          href={`/profile/${currentListing.ownerId}`}
                          className="inline-block text-body-sm text-primary-600 hover:text-primary-700 underline"
                        >
                          {t('listingDetail.seeOwnerListings')}
                        </Link>
                      </div>
                    )}
                  </div>
                ) : isAgentListing && hasAgency ? (
                  // Agent Listing WITH Agency
                  <div className="mb-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                          </svg>
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          {propertyDetails.contactName || 
                           (currentListing.owner?.profileData?.firstName 
                             ? `${currentListing.owner.profileData.firstName} ${currentListing.owner?.profileData?.lastName || ''}`.trim()
                             : t('listingDetail.agentDefault'))}
                        </div>
                        <div className="text-sm text-gray-600">{t('listingDetail.agent')}</div>
                      </div>
                    </div>
                    <Button
                      variant="success"
                      fullWidth
                      onClick={() => setShowPhone(!showPhone)}
                    >
                      {t('listingDetail.showPhone')}
                    </Button>
                    {showPhone && contactPhone && (
                      <div className="mt-2 text-center text-lg font-medium text-gray-900">
                        {contactPhone}
                      </div>
                    )}

                    {/* Agency Info Section */}
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      {/* Agency Logo and Name */}
                      <div className="flex items-center gap-3 mb-3">
                        {currentListing.owner?.agencyLogoUrl && (
                          <Image
                            src={currentListing.owner.agencyLogoUrl}
                            alt={currentListing.owner.agencyName || t('listingDetail.agency')}
                            width={48}
                            height={48}
                            className="rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <div className="font-bold text-gray-900 text-base">
                            {currentListing.owner?.agencyName || t('listingDetail.agency')}
                          </div>
                </div>
              </div>

                      {/* Agency Description */}
                      {currentListing.owner?.agencyDescription && (
                        <p className="text-sm text-gray-700 mb-3">
                          {currentListing.owner.agencyDescription}
                        </p>
                      )}

                      {/* Agency Location */}
                      {currentListing.owner?.agencyAddress && (
                        <div className="flex items-start gap-2 mb-2 text-sm text-gray-600">
                          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <span>{currentListing.owner.agencyAddress}</span>
                        </div>
                      )}

                      {/* Agency Working Hours */}
                      {currentListing.owner?.agencyWorkingHours && (
                        <div className="flex items-start gap-2 mb-3 text-sm text-gray-600">
                          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>{currentListing.owner.agencyWorkingHours}</span>
                        </div>
                      )}

                      {/* Agency Link - Show link to agency page */}
                      {currentListing.owner?.agencyId && (
                        <Button
                          href={`/agencies/${currentListing.owner.agencyId}`}
                          variant="primary"
                          size="sm"
                          leftIcon={
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          }
                          className="mt-3"
                        >
                          {t('listingDetail.seeAgencyListings')}
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  // Agent Listing WITHOUT Agency
                  <div className="mb-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          {propertyDetails.contactName || 
                           (currentListing.owner?.profileData?.firstName 
                             ? `${currentListing.owner.profileData.firstName} ${currentListing.owner?.profileData?.lastName || ''}`.trim()
                             : t('listingDetail.agentDefault'))}
                        </div>
                        <div className="text-sm text-gray-600">{t('listingDetail.agent')}</div>
                      </div>
                    </div>
                    <Button
                      variant="success"
                      fullWidth
                      onClick={() => setShowPhone(!showPhone)}
                    >
                      {t('listingDetail.showPhone')}
                    </Button>
                    {showPhone && contactPhone && (
                      <div className="mt-2 text-center text-lg font-medium text-gray-900">
                        {contactPhone}
                      </div>
                    )}

                    {/* Agent Profile Link - Only show if more than 1 listing */}
                    {loadingCounts && (
                      <div className="mt-6 pt-6 border-t border-gray-200">
                        <div className="h-4 w-40 bg-gray-200 rounded animate-pulse mb-2"></div>
                        <div className="h-4 w-56 bg-gray-200 rounded animate-pulse"></div>
                      </div>
                    )}
                    {ownerListingCount !== null && ownerListingCount > 1 && (
                      <div className="mt-6 pt-6 border-t border-gray-200">
                        <div className="mb-2">
                          <div className="font-bold text-gray-900 text-base">
                            {propertyDetails.contactName || 
                             (currentListing.owner?.profileData?.firstName 
                               ? `${currentListing.owner.profileData.firstName} ${currentListing.owner?.profileData?.lastName || ''}`.trim()
                               : currentListing.owner?.mobileNumber || t('listingDetail.agentDefault'))}
                          </div>
                        </div>
                        <Link
                          href={`/profile/${currentListing.ownerId}`}
                          className="inline-block text-body-sm text-primary-600 hover:text-primary-700 underline"
                        >
                          {t('listingDetail.seeAgentListings')}
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {/* Promotion Buttons - Same icons as everywhere (promotionDisplay): ⭐ İrəli çək, 💎 VIP, 👑 Premium */}
                <div className="space-y-2 pt-4 border-t border-gray-200">
                  <p className="text-sm font-semibold text-gray-700 mb-3">{t('listingDetail.promoteListingHeading')}</p>

                  {/* İrəli çək (HIGHLIGHT) – 3 AZN, star icon */}
                  {(() => {
                    const c = getPromotionDisplay('highlight');
                    return (
                      <button
                        onClick={() => isMyListing && currentListing.status === ListingStatus.PUBLISHED ? setPromotionModalType('HIGHLIGHT') : null}
                        disabled={!isMyListing || currentListing.status !== ListingStatus.PUBLISHED}
                        className={`w-full flex items-center justify-between px-4 py-2 border rounded-lg transition-all ${
                          isMyListing && currentListing.status === ListingStatus.PUBLISHED
                            ? 'border-warning-300 bg-warning-50 hover:bg-warning-100 hover:border-warning-400 cursor-pointer'
                            : 'border-gray-300 bg-gray-50 opacity-75 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base" aria-hidden>{c.icon}</span>
                          <span className="text-sm font-medium text-gray-900">{t('listingDetail.promotionHighlightName')}</span>
                        </div>
                        <span className="text-xs text-gray-600">
                          {t('listingDetail.promotionPriceFrom').replace('{{amount}}', '3')}
                        </span>
                      </button>
                    );
                  })()}

                  {/* VIP (FEATURED) – 5 AZN, diamond icon */}
                  {(() => {
                    const c = getPromotionDisplay('featured');
                    return (
                      <button
                        onClick={() => isMyListing && currentListing.status === ListingStatus.PUBLISHED ? setPromotionModalType('FEATURED') : null}
                        disabled={!isMyListing || currentListing.status !== ListingStatus.PUBLISHED}
                        className={`w-full flex items-center justify-between px-4 py-2 border rounded-lg transition-all ${
                          isMyListing && currentListing.status === ListingStatus.PUBLISHED
                            ? 'border-purple-300 bg-purple-50 hover:bg-purple-100 hover:border-purple-400 cursor-pointer'
                            : 'border-gray-300 bg-gray-50 opacity-75 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base" aria-hidden>{c.icon}</span>
                          <span className="text-sm font-medium text-gray-900">{t('listingDetail.promotionVipName')}</span>
                        </div>
                        <span className="text-xs text-gray-600">
                          {t('listingDetail.promotionPriceFrom').replace('{{amount}}', '5')}
                        </span>
                      </button>
                    );
                  })()}

                  {/* Premium (TOP_PLACEMENT) – 7 AZN, crown icon */}
                  {(() => {
                    const c = getPromotionDisplay('top_placement');
                    return (
                      <button
                        onClick={() => isMyListing && currentListing.status === ListingStatus.PUBLISHED ? setPromotionModalType('TOP_PLACEMENT') : null}
                        disabled={!isMyListing || currentListing.status !== ListingStatus.PUBLISHED}
                        className={`w-full flex items-center justify-between px-4 py-2 border rounded-lg transition-all ${
                          isMyListing && currentListing.status === ListingStatus.PUBLISHED
                            ? 'border-primary-300 bg-primary-50 hover:bg-primary-100 hover:border-primary-400 cursor-pointer'
                            : 'border-gray-300 bg-gray-50 opacity-75 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base" aria-hidden>{c.icon}</span>
                          <span className="text-sm font-medium text-gray-900">{t('listingDetail.promotionPremiumName')}</span>
                        </div>
                        <span className="text-xs text-gray-600">
                          {t('listingDetail.promotionPriceFrom').replace('{{amount}}', '7')}
                        </span>
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Promotion Modal */}
      {promotionModalType && (
        <PromotionModal
          listingId={currentListing.id}
          isOpen={!!promotionModalType}
          onClose={() => setPromotionModalType(null)}
          defaultSelectedType={promotionModalType}
          onSuccess={() => {
            setPromotionModalType(null);
            window.location.reload();
          }}
        />
      )}

      {/* Map Modal (safe: address may be null for removed listings) */}
      {currentListing.address?.lat && currentListing.address?.lng && (
        <MapModal
          isOpen={showMapModal}
          onClose={() => setShowMapModal(false)}
          lat={currentListing.address.lat}
          lng={currentListing.address.lng}
          address={`${currentListing.address?.street || ''}, ${currentListing.address?.city || ''}${currentListing.address?.district ? `, ${currentListing.address.district}` : ''}`.trim()}
        />
      )}
    </div>
  );
}
