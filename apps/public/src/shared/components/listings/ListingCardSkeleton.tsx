'use client';

export function ListingCardSkeleton() {
  return (
    <div className="h-full bg-white rounded-lg overflow-hidden shadow-sm animate-pulse flex flex-col">
      {/* Image: same as ListingCard - shorter on mobile */}
      <div className="relative w-full flex-shrink-0 bg-gray-200 overflow-hidden aspect-[3/2] sm:aspect-[4/3]">
        <div className="absolute inset-0 bg-gray-300" />
      </div>

      <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4">
        <div className="mb-1 sm:mb-1.5 flex-shrink-0">
          <div className="h-3.5 sm:h-4 w-20 sm:w-24 bg-gray-200 rounded" />
        </div>
        <div className="mb-1 sm:mb-1.5">
          <div className="h-2.5 sm:h-3 w-16 sm:w-20 bg-gray-200 rounded" />
        </div>
        <div className="mb-1.5 sm:mb-2">
          <div className="h-2.5 sm:h-3 w-28 sm:w-36 bg-gray-200 rounded" />
        </div>
        <div className="mt-auto pt-1.5 sm:pt-2 border-t border-gray-100 flex-shrink-0">
          <div className="h-2.5 sm:h-3 w-20 sm:w-24 bg-gray-200 rounded" />
        </div>
      </div>
    </div>
  );
}
