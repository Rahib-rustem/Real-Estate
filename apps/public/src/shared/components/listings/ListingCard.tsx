'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ListingResponse, ListingType } from '@apartments/shared';
import { useFavorites } from '@/shared/hooks/favorites';
import { useState, useEffect } from 'react';
import { getListingPromotions, Promotion } from '@/shared/libs/api';

interface ListingCardProps {
  listing: ListingResponse;
}

export function ListingCard({ listing }: ListingCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(listing.id);
  const primaryMedia = listing.media?.find((m) => m.isPrimary) || listing.media?.[0];
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  useEffect(() => {
    // Load promotions for this listing
    getListingPromotions(listing.id)
      .then(setPromotions)
      .catch(() => {
        // Silently fail - not critical for card display
      });
  }, [listing.id]);

  // Check if listing has specific promotion type
  const hasPromotion = (type: string) => {
    return promotions.some(p => p.type === type && p.status === 'ACTIVE');
  };

  const isTopPlacement = hasPromotion('TOP_PLACEMENT');
  const isFeatured = hasPromotion('FEATURED');
  const isHighlight = hasPromotion('HIGHLIGHT');
  // Format price like "2 400₼" or "172 000₼" with space for thousands
  const formattedPrice = Math.round(listing.price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';

  // Determine rental period indicator
  const rentalPeriod =
    listing.listingType === ListingType.RENT && listing.propertyDetails?.rentalType
      ? listing.propertyDetails.rentalType === 'daily'
        ? 'Günlük'
        : 'Ay'
      : null;

  // Check if this listing is from an agent who belongs to an agency
  const isAgencyListing = listing.ownerType === 'agent' &&
                          listing.owner?.userType === 'agent' &&
                          listing.owner?.agencyId;

  // Check if this listing belongs to a residential complex
  const isFromComplex = !!(listing as any).residentialComplexId;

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

  return (
    <Link href={`/listings/${listing.id}`} className="group block">
      <div className={`bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200 ${isHighlight ? 'ring-2 ring-yellow-400 bg-gradient-to-br from-yellow-50 to-white' : ''}`}>
        {/* Image Container */}
        <div className="relative w-full bg-gray-100 overflow-hidden" style={{ aspectRatio: '4/3', minHeight: '200px' }}>
          {primaryMedia ? (
            <Image
              src={primaryMedia.url}
              alt={listing.title || 'Listing image'}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
              unoptimized
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
              <svg
                className="w-16 h-16"
                fill="none"
                stroke="#D1D5DB"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  stroke="#D1D5DB"
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          )}
          <button
            onClick={(e) => {
              e.preventDefault();
              toggleFavorite(listing);
            }}
            className="absolute top-2 left-2 p-2 rounded-full bg-white/90 hover:bg-white shadow z-10"
            aria-label="Favoritə əlavə et"
          >
            <svg
              className="w-5 h-5"
              fill={favorite ? '#ef4444' : 'none'}
              stroke={favorite ? '#ef4444' : '#374151'}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                stroke={favorite ? '#ef4444' : '#374151'}
                d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 21.682 4.318 12.682a4.5 4.5 0 010-6.364z"
              />
            </svg>
          </button>
          {/* Premium Icon - Bottom Right Corner (like bina.az) */}
          {(isFeatured || isTopPlacement) && (
            <div className="absolute bottom-2 right-2 z-10">
              <svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="25" cy="25" r="25" fill="#FFD700" opacity="0.95"/>
                <path d="M25 10L28.09 19.85H38.18L30.05 25.65L33.14 35.5L25 29.7L16.86 35.5L19.95 25.65L11.82 19.85H21.91L25 10Z" fill="white"/>
              </svg>
            </div>
          )}
          {/* Top Right Badges */}
          <div className="absolute top-2 right-2 flex flex-col gap-1 z-10">
            {isFromComplex && (
              <div className="bg-green-600 text-white px-2 py-1 rounded text-xs font-medium">
                Kompleks
              </div>
            )}
            {isAgencyListing && !isFromComplex && (
              <div className="bg-blue-600 text-white px-2 py-1 rounded text-xs font-medium">
                Agentlik
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Price - First */}
          <div className="mb-2">
            <span className="text-2xl font-bold text-primary-900">{formattedPrice}</span>
            {rentalPeriod && (
              <span className="text-sm text-primary-600 ml-1">/{rentalPeriod}</span>
            )}
          </div>

          {/* Address */}
          <div className="text-sm text-primary-700 mb-2">
            {listing.address?.city}
            {listing.address?.district && `, ${listing.address.district}`}
          </div>

          {/* Features: "3 otaqlı • 125 m² • 12/20 mərtəbə" */}
          {features.length > 0 && (
            <div className="text-sm text-primary-600 mb-3">
              {features.join(' • ')}
            </div>
          )}

          {/* Bottom Time: "Bakı, bugün 11:40" */}
          <div className="text-xs text-primary-500 pt-3 border-t border-gray-100">
            {listing.address?.city}, {formatDate(new Date(listing.createdAt))}
          </div>
        </div>
      </div>
    </Link>
  );
}
