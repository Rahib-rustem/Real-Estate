'use client';

import { useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/design-system';
import { ListingResponse, ListingType } from '@/lib/apartments-shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useFavorites } from '@/shared/hooks/favorites';
import { PromotionBadge } from './PromotionBadge';
import { recordPromotionImpression, recordPromotionClick } from '@/shared/libs/api';

interface ListingCardProps {
  listing: ListingResponse;
}

export function ListingCard({ listing }: ListingCardProps) {
  const { t } = useI18n();
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(listing.id);
  const primaryMedia = listing.media?.find((m) => m.isPrimary) || listing.media?.[0];

  // Use promotions data that's already included in the listing response
  // Backend already filters to only active promotions within date range
  const promotions = listing.promotions || [];

  // Check if listing has specific promotion type
  // Backend already filters by status='active' and date range, so we just check type
  const hasPromotion = (type: string) => {
    return promotions.some(p => p.type === type);
  };

  const isTopPlacement = hasPromotion('top_placement');
  const isFeatured = hasPromotion('featured');
  const isHighlight = hasPromotion('highlight');
  const hasAnyPromotion = isTopPlacement || isFeatured || isHighlight;
  const promotionIds = promotions.filter((p) => p.id).map((p) => p.id);

  // Track impression when promoted listing card enters viewport
  const cardRef = useRef<HTMLDivElement>(null);
  const impressionRecorded = useRef(false);
  useEffect(() => {
    if (!hasAnyPromotion || promotionIds.length === 0 || impressionRecorded.current) return;
    const el = cardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (impressionRecorded.current) return;
        const [entry] = entries;
        if (entry?.isIntersecting) {
          impressionRecorded.current = true;
          promotionIds.forEach((id) => recordPromotionImpression(id));
        }
      },
      { threshold: 0.5, rootMargin: '50px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasAnyPromotion, promotionIds.join(',')]);

  const handleClick = () => {
    if (hasAnyPromotion && promotionIds.length > 0) {
      promotionIds.forEach((id) => recordPromotionClick(id));
    }
  };

  // Format price like "2 400₼" or "172 000₼" with space for thousands
  const formattedPrice = Math.round(listing.price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';

  // Determine rental period indicator
  const rentalPeriod =
    listing.listingType === ListingType.RENT && listing.propertyDetails?.rentalType
      ? listing.propertyDetails.rentalType === 'daily'
        ? t('listings.daily')
        : t('listings.rentalMonth')
      : null;

  // Check if this listing is from an agent who belongs to an agency
  const isAgencyListing = listing.ownerType === 'agent' &&
                          listing.owner?.userType === 'agent' &&
                          listing.owner?.agencyId;

  // Check if this listing belongs to a residential complex
  const isFromComplex = !!listing.residentialComplex?.id;

  // Format date as "Bakı, bugün 11:40" or "Bakı, 28 May"
  const formatDate = (date: Date) => {
    const now = new Date();
    const listingDate = new Date(date);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const listingDay = new Date(listingDate.getFullYear(), listingDate.getMonth(), listingDate.getDate());

    if (listingDay.getTime() === today.getTime()) {
      // Today - show time
      const hours = listingDate.getHours().toString().padStart(2, '0');
      const minutes = listingDate.getMinutes().toString().padStart(2, '0');
      return `bugün ${hours}:${minutes}`;
    } else {
      // Not today - show date
      const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
      const day = listingDate.getDate();
      const month = months[listingDate.getMonth()];
      return `${day} ${month}`;
    }
  };

  // Build features string: "3 otaqlı • 125 m² • 12/20 mərtəbə"
  const features: string[] = [];
  if (listing.propertyDetails?.roomCount) {
    features.push(`${listing.propertyDetails.roomCount} otaqlı`);
  }
  if (listing.propertyDetails?.area) {
    features.push(`${listing.propertyDetails.area} m²`);
  }
  if (listing.propertyDetails?.floor && listing.propertyDetails?.totalFloors) {
    features.push(`${listing.propertyDetails.floor}/${listing.propertyDetails.totalFloors} mərtəbə`);
  } else if (listing.propertyDetails?.floor) {
    features.push(`${listing.propertyDetails.floor} mərtəbə`);
  }

  // Card styling - uniform for all listings (icons distinguish promotion types)
  const getCardClasses = () => {
    return "rounded-lg overflow-hidden bg-white shadow-card";
  };

  return (
    <Link href={`/listings/${listing.id}`} className="block h-full" onClick={handleClick}>
      <div ref={cardRef} className={`${getCardClasses()} h-full flex flex-col`}>
        {/* Image: shorter on mobile (3/2), 4/3 on tablet+ */}
        <div className="relative w-full flex-shrink-0 bg-gray-100 overflow-hidden aspect-[3/2] sm:aspect-[4/3]">
          {primaryMedia ? (
            <Image
              src={primaryMedia.url}
              alt={listing.title || 'Listing image'}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <svg
                className="w-16 h-16 text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.preventDefault();
              toggleFavorite(listing);
            }}
            aria-label={t('listingCard.addToFavorites')}
            className={`absolute top-2 left-2 p-1.5 sm:p-2 rounded-full bg-white/90 hover:bg-white shadow z-10 min-w-0 h-auto ${favorite ? 'text-error-400 sm:text-error-600' : 'text-gray-400 sm:text-gray-700'}`}
          >
            <svg
              className="w-4 h-4 sm:w-5 sm:h-5"
              fill={favorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 21.682 4.318 12.682a4.5 4.5 0 010-6.364z"
              />
            </svg>
          </Button>
          {/* Promotion Badges */}
          {isTopPlacement && <PromotionBadge type="top_placement" position="top-right" />}
          {isFeatured && !isTopPlacement && <PromotionBadge type="featured" position="top-right" />}
          {isHighlight && !isTopPlacement && !isFeatured && <PromotionBadge type="highlight" position="top-right" />}

          {/* Other Badges (Kompleks, Agentlik) - stacked below promotion badge if present; smaller on mobile */}
          <div className={`absolute ${(isTopPlacement || isFeatured || isHighlight) ? 'top-14' : 'top-2'} right-2 flex flex-col gap-0.5 sm:gap-1 z-10`}>
            {isFromComplex && (
              <div className="bg-success-600 text-white px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-sm text-label-xs sm:text-body-xs font-medium">
                {t('listingCard.complex')}
              </div>
            )}
            {isAgencyListing && !isFromComplex && (
              <div className="bg-primary-600 text-white px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-sm text-label-xs sm:text-body-xs font-medium">
                {t('listingCard.agency')}
              </div>
            )}
          </div>
        </div>

        {/* Content - flex-1 for equal height cards */}
        <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4">
          {/* Price - slightly reduced (mobile 14px → tablet 16px → desktop 18px) */}
          <div className="mb-1 sm:mb-1.5 flex-shrink-0">
            <span className="text-body-sm sm:text-body-md md:text-body-lg font-bold text-gray-900">{formattedPrice}</span>
            {rentalPeriod && (
              <span className="text-label-sm sm:text-body-xs text-gray-600 ml-1">/{rentalPeriod}</span>
            )}
          </div>

          {/* Address - mobile: single line + ... */}
          <div className="text-label-sm sm:text-body-xs text-gray-900 mb-1 sm:mb-1.5 min-w-0 line-clamp-1 sm:line-clamp-none">
            {listing.address?.city}
            {listing.address?.district && `, ${listing.address.district}`}
          </div>

          {/* Features - mobile: single line + ... */}
          {features.length > 0 && (
            <div className="text-label-sm sm:text-body-xs text-gray-700 mb-1.5 sm:mb-2 min-w-0 line-clamp-1 sm:line-clamp-none">
              {features.join(' • ')}
            </div>
          )}

          {/* Bottom Time: "Bakı, bugün 11:40" - push to bottom for equal height */}
          <div className="mt-auto pt-1.5 sm:pt-2 border-t border-gray-100 flex-shrink-0">
            <span className="text-label-xs sm:text-label-sm text-gray-500">
              {listing.address?.city}, {formatDate(new Date(listing.createdAt))}
            </span>
          </div>

          {/* Rejection Reason - Show if listing is rejected */}
          {listing.status === 'rejected' && listing.rejectionReason && (
            <div className="mt-3 p-2 bg-error-50 border border-error-200 rounded-sm text-body-xs">
              <p className="font-medium text-error-800 mb-1">❌ {t('listingCard.rejected')}</p>
              <p className="text-error-700">{listing.rejectionReason}</p>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
