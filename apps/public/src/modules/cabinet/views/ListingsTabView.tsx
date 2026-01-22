'use client';

import { Button } from '@/design-system';
import { cn } from '@/design-system/utils';
import { ListingCard } from '@/shared/components/listings';
import type { ListingResponse } from '@apartments/shared';
import { ListingsSkeleton } from '../components/ListingsSkeleton';

interface ListingsTabViewProps {
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  loading: boolean;
  filteredListings: ListingResponse[];
  totalCount: number;
  paymentPendingCount: number;
  publishedCount: number;
  expiredCount: number;
  pendingCount: number;
  rejectedCount: number;
}

export function ListingsTabView({
  statusFilter,
  setStatusFilter,
  loading,
  filteredListings,
  totalCount,
  paymentPendingCount,
  publishedCount,
  expiredCount,
  pendingCount,
  rejectedCount,
}: ListingsTabViewProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1 flex-wrap">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('all')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            Bütün elanlar ({totalCount})
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('payment_pending')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'payment_pending'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            Ödəniş gözləyir ({paymentPendingCount})
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('published')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'published'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            Hazırda saytda ({publishedCount})
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('expired')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'expired'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            Vaxtı bitmiş ({expiredCount})
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('pending')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'pending'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            Yoxlanışda ({pendingCount})
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('rejected')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'rejected'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            Qəbul olunmayan ({rejectedCount})
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        {loading ? (
          <ListingsSkeleton />
        ) : filteredListings.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">
              {statusFilter === 'all'
                ? 'Hələ heç bir elan yoxdur'
                : 'Bu bölmədə elan yoxdur'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
