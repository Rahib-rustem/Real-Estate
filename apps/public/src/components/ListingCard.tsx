import Link from 'next/link';
import Image from 'next/image';
import { ListingResponse, ListingType } from '@apartments/shared';

interface ListingCardProps {
  listing: ListingResponse;
}

export function ListingCard({ listing }: ListingCardProps) {
  const primaryMedia = listing.media?.find((m) => m.isPrimary) || listing.media?.[0];
  const price = new Intl.NumberFormat('az-AZ', {
    style: 'currency',
    currency: 'AZN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(listing.price);

  // Determine rental period indicator
  const rentalPeriod =
    listing.listingType === ListingType.RENT && listing.propertyDetails?.rentalType
      ? listing.propertyDetails.rentalType === 'daily'
        ? 'Günlük'
        : 'Ay'
      : null;

  return (
    <Link href={`/listings/${listing.id}`} className="group block">
      <div className="bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200">
        {/* Image Container */}
        <div className="relative w-full aspect-[4/3] bg-gray-100 overflow-hidden">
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
            <div className="absolute inset-0 flex items-center justify-center">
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
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Price */}
          <div className="mb-2">
            <span className="text-2xl font-bold text-primary-900">{price}</span>
            {rentalPeriod && (
              <span className="text-sm text-primary-600 ml-1">/{rentalPeriod}</span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-base font-medium text-primary-900 mb-2 line-clamp-2 group-hover:text-primary-700 transition-colors">
            {listing.title}
          </h3>

          {/* Location */}
          <div className="flex items-center text-sm text-primary-600 mb-3">
            <svg
              className="w-4 h-4 mr-1 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="line-clamp-1">
              {listing.address.city}{listing.address.district && `, ${listing.address.district}`}
            </span>
          </div>

          {/* Meta Info */}
          <div className="flex items-center gap-3 text-xs text-primary-600 pt-3 border-t border-gray-100">
            <div className="flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {new Date(listing.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </div>
            <div className="flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              {Math.floor(Math.random() * 100) + 10}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
