'use client';

import Link from 'next/link';
import { ListingCard, ListingCardSkeleton } from '@/shared/components/listings';
import { ListingResponse } from '@/lib/apartments-shared';
import { useI18n } from '@/shared/contexts/I18nContext';

interface ListingGridProps {
  listings: ListingResponse[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onLoadMore: () => void;
  excludePromoted?: boolean; // Exclude VIP/Premium listings when shown in separate sections
  viewMode?: 'grid' | 'list'; // Grid or list view
  showTitle?: boolean; // Show/hide the "Bütün Elanlar" title
}

export const ListingGrid = ({
  listings,
  loading,
  loadingMore,
  error,
  hasMore,
  currentPage,
  totalPages,
  totalCount,
  onLoadMore,
  excludePromoted = false,
  viewMode = 'grid',
  showTitle = true,
}: ListingGridProps) => {
  const { t } = useI18n();

  // Filter out VIP/Premium listings if excludePromoted is true
  const displayListings = excludePromoted
    ? listings.filter((listing) => {
        const hasVIP = listing.promotions?.some(
          (promo) =>
            promo.type === 'top_placement' &&
            promo.status === 'active' &&
            new Date(promo.startAt) < new Date() &&
            new Date(promo.endAt) > new Date()
        );
        const hasPremium = listing.promotions?.some(
          (promo) =>
            promo.type === 'featured' &&
            promo.status === 'active' &&
            new Date(promo.startAt) < new Date() &&
            new Date(promo.endAt) > new Date()
        );
        return !hasVIP && !hasPremium;
      })
    : listings;

  // Remove padding and max-width when used inside FilteredRegularSection (showTitle=false)
  // The parent section already has padding and max-width for alignment with VIP section
  const containerClasses = showTitle 
    ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-0'
    : 'py-0';
  
  return (
    <main className={containerClasses}>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-6">
          Elanlar yüklənərkən xəta baş verdi
        </div>
      )}

      {loading ? (
        <>
          <div className="flex items-center justify-between mb-6">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 20 }).map((_, index) => (
              <div key={`skeleton-${index}`} className="w-full min-w-0 h-full">
                <ListingCardSkeleton />
              </div>
            ))}
          </div>
        </>
      ) : displayListings.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-primary-900 mb-3">Heç bir elan tapılmadı</h3>
          <p className="text-primary-600 mb-6">İlk elanı siz yerləşdirin</p>
          <Link
            href="/create"
            className="inline-flex items-center px-6 py-3 bg-accent-green text-white font-semibold rounded-lg hover:bg-green-600 transition-colors shadow-sm"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            İlk elanı əlavə et
          </Link>
        </div>
      ) : (
        <>
          {showTitle && (
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">
                {t('listings.allListings') || 'Bütün Elanlar'}
              </h2>
            </div>
          )}

          <div className={
            viewMode === 'grid'
              ? `grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 ${showTitle ? 'gap-4' : 'gap-4 sm:gap-5 lg:gap-6'}`
              : 'flex flex-col gap-4'
          }>
            {displayListings.map((listing) => (
              <div key={listing.id} className={viewMode === 'list' ? 'w-full' : 'w-full min-w-0 h-full'}>
                <ListingCard listing={listing} />
              </div>
            ))}
            {loadingMore && (
              <>
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={`skeleton-more-${index}`} className="w-full min-w-0 h-full">
                    <ListingCardSkeleton />
                  </div>
                ))}
              </>
            )}
          </div>

          {/* Load More Button */}
          <div className="flex flex-col items-center justify-center gap-4 py-8">
            {hasMore && (
              <button
                onClick={onLoadMore}
                disabled={loadingMore}
                className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg hover:bg-primary-800 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingMore ? t('common.loadingMore') : t('common.loadMore')}
              </button>
            )}
            {!hasMore && displayListings.length > 0 && (
              <div className="text-center text-primary-600 py-4">
                <p>{t('common.allLoaded')}</p>
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
};

