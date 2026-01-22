'use client';

export function ListingCardSkeleton() {
  return (
    <div className="h-full bg-white rounded-lg overflow-hidden shadow-sm animate-pulse flex flex-col">
      {/* Image: same as ListingCard - shorter on mobile */}
      <div className="relative w-full flex-shrink-0 bg-gray-200 overflow-hidden aspect-[3/2] sm:aspect-[4/3]">
        <div className="absolute inset-0 bg-gray-300" />
      </div>

      <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4">
        <div className="mb-1.5 sm:mb-2 flex-shrink-0">
          <div className="h-4 sm:h-5 w-24 sm:w-28 bg-gray-200 rounded" />
        </div>
        <div className="mb-1.5 sm:mb-2">
          <div className="h-3 sm:h-4 w-20 sm:w-24 bg-gray-200 rounded" />
        </div>
        <div className="mb-2 sm:mb-3">
          <div className="h-3 sm:h-4 w-32 sm:w-40 bg-gray-200 rounded" />
        </div>
        <div className="mt-auto pt-2 sm:pt-3 border-t border-gray-100 flex-shrink-0">
          <div className="h-3 w-24 sm:w-28 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  );
}
