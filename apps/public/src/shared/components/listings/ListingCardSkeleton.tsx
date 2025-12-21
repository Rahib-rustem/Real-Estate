'use client';

export function ListingCardSkeleton() {
  return (
    <div className="bg-white rounded-lg overflow-hidden shadow-sm animate-pulse">
      {/* Image Container - Same aspect ratio as ListingCard */}
      <div className="relative w-full bg-gray-200 overflow-hidden" style={{ aspectRatio: '4/3', minHeight: '200px' }}>
        <div className="absolute inset-0 bg-gray-300" />
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Price Skeleton */}
        <div className="mb-2">
          <div className="h-7 w-32 bg-gray-200 rounded" />
        </div>

        {/* Address Skeleton */}
        <div className="mb-2">
          <div className="h-4 w-24 bg-gray-200 rounded" />
        </div>

        {/* Features Skeleton */}
        <div className="mb-3">
          <div className="h-4 w-40 bg-gray-200 rounded" />
        </div>

        {/* Bottom Time Skeleton */}
        <div className="pt-3 border-t border-gray-100">
          <div className="h-3 w-28 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  );
}

