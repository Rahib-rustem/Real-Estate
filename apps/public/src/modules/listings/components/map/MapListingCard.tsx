'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ListingResponse, ListingType } from '@/lib/apartments-shared';

interface MapListingCardProps {
  listing: ListingResponse;
  isHighlighted?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onClick?: () => void;
}

export function MapListingCard({
  listing,
  isHighlighted,
  onMouseEnter,
  onMouseLeave,
  onClick,
}: MapListingCardProps) {
  const primaryMedia = listing.media?.find((m) => m.isPrimary) || listing.media?.[0];

  const formattedPrice = Math.round(listing.price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';

  const rentalPeriod =
    listing.listingType === ListingType.RENT && listing.propertyDetails?.rentalType
      ? listing.propertyDetails.rentalType === 'daily'
        ? '/Günlük'
        : '/Ay'
      : '';

  const features: string[] = [];
  if (listing.propertyDetails?.roomCount) {
    features.push(`${listing.propertyDetails.roomCount} otaq`);
  }
  if (listing.propertyDetails?.area) {
    features.push(`${listing.propertyDetails.area} m²`);
  }
  if (listing.propertyDetails?.floor && listing.propertyDetails?.totalFloors) {
    features.push(`${listing.propertyDetails.floor}/${listing.propertyDetails.totalFloors}`);
  }

  return (
    <Link
      href={`/listings/${listing.id}`}
      data-listing-id={listing.id}
      className={`flex gap-3 p-2 rounded-lg transition-all duration-150 cursor-pointer ${
        isHighlighted
          ? 'bg-red-50 ring-2 ring-red-400'
          : 'bg-white hover:bg-gray-50'
      }`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={(e) => {
        if (onClick) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      {/* Image */}
      <div className="relative w-[120px] h-[90px] flex-shrink-0 rounded-md overflow-hidden bg-gray-100">
        {primaryMedia ? (
          <Image
            src={primaryMedia.url}
            alt={listing.title || 'Elan'}
            fill
            className="object-cover"
            sizes="120px"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
        <div>
          <div className="font-bold text-sm text-gray-900">
            {formattedPrice}
            <span className="text-xs font-normal text-gray-500">{rentalPeriod}</span>
          </div>
          <div className="text-xs text-gray-600 truncate mt-0.5">
            {listing.address?.city}
            {listing.address?.district && `, ${listing.address.district}`}
          </div>
        </div>
        {features.length > 0 && (
          <div className="text-xs text-gray-500 truncate">
            {features.join(' · ')}
          </div>
        )}
      </div>
    </Link>
  );
}
