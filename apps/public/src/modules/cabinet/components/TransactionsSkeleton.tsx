'use client';

export function TransactionsSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="p-4 bg-white border border-gray-200 rounded-lg">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="h-4 w-48 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="h-3 w-24 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div className="text-right">
              <div className="h-3 w-16 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
          <div className="mt-3 h-3 w-32 bg-gray-200 rounded animate-pulse"></div>
        </div>
      ))}
    </div>
  );
}
