'use client';

import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getListings } from '@/shared/libs/api';
import { Button } from '@/design-system';
import { ListingResponse, ListingFilters } from '@/lib/apartments-shared';
import { buildApiFilters } from '../utils/buildApiFilters';
import { FilterState } from '../types';
import { ListingGrid } from './ListingGrid';
import { useVIPSectionContext } from '../contexts/VIPSectionContext';

interface FilteredRegularSectionProps {
  filter: FilterState;
  listingTypeFilter: 'sale' | 'rent' | null;
}

type SortKey = {
  sortBy: 'publishedAt' | 'updatedAt' | 'area' | 'price';
  sortOrder: 'asc' | 'desc';
};

type SortOption = SortKey & { label: string };

const DEFAULT_SORT_KEY: SortKey = { sortBy: 'publishedAt', sortOrder: 'desc' };

/**
 * FilteredRegularSection Component (bina.az style - "Elanlar" section)
 * Displays ALL listings (VIP, Premium, Highlight, Regular) MIXED together.
 * 
 * bina.az behavior: 
 * - VIP Elanlar section: Shows VIP + Premium (limited preview, ~8 items)
 * - Elanlar section: Shows ALL listings MIXED together (no promotion priority ordering)
 *   - VIP and Premium listings appear with their icons (crown, diamond)
 *   - Highlight listings appear but bina.az doesn't show Highlight icon (we show it, which is fine)
 *   - Regular listings appear without icons
 * 
 * Ordering: NO promotion priority - all types mixed together
 * Ordered by user-selected sort only (publishedAt DESC by default = most recent first)
 * This matches bina.az: most recently published/promoted listings appear first, regardless of promotion type
 * 
 * Note: There may be some overlap between VIP Elanlar and Elanlar sections,
 * but VIP Elanlar is just a "featured preview" - Elanlar shows the complete mixed list.
 * 
 * Includes sort options: Tarix (Date), Sahə (Area), Qiymət (Price) - ascending/descending
 */
export function FilteredRegularSection({ filter, listingTypeFilter }: FilteredRegularSectionProps) {
  const { t, language } = useI18n();
  const numberLocale = language === 'az' ? 'az-AZ' : language === 'ru' ? 'ru-RU' : 'en-GB';
  const sortOptions = useMemo<SortOption[]>(
    () => [
      { label: t('filter.sortNewest'), sortBy: 'publishedAt', sortOrder: 'desc' },
      { label: t('filter.sortUpdated'), sortBy: 'updatedAt', sortOrder: 'desc' },
      { label: t('filter.sortAreaAsc'), sortBy: 'area', sortOrder: 'asc' },
      { label: t('filter.sortAreaDesc'), sortBy: 'area', sortOrder: 'desc' },
      { label: t('filter.sortPriceAsc'), sortBy: 'price', sortOrder: 'asc' },
      { label: t('filter.sortPriceDesc'), sortBy: 'price', sortOrder: 'desc' },
    ],
    [t],
  );
  const [sortKey, setSortKey] = useState<SortKey>(DEFAULT_SORT_KEY);
  const sortOption = useMemo(
    () => sortOptions.find((o) => o.sortBy === sortKey.sortBy && o.sortOrder === sortKey.sortOrder) ?? sortOptions[0],
    [sortOptions, sortKey],
  );
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const loadedRef = useRef(false);
  const didInitialLoadWithEmptyVipRef = useRef(false);
  const { vipSectionListingIds } = useVIPSectionContext();

  const loadListings = useCallback(async (page: number, append: boolean = false, sort: SortKey = sortKey) => {
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      // bina.az Elanlar section: Show listings MIXED together
      // Logic: 
      // - Regular listings: ALL appear
      // - Promoted listings: Only RECENTLY promoted ones appear (e.g., promoted in last 30 days)
      //   This explains why SOME promoted listings appear, not all
      // - NO promotion priority ordering - all types mixed, ordered by user-selected sort only
      // - Default: Most recently published first (publishedAt DESC)
      // - VIP Elanlar section above shows first ~8 VIP + Premium as a preview
      // - Exclude those IDs to prevent duplicates
      const apiFilters: ListingFilters = {
        ...buildApiFilters(filter, listingTypeFilter, page, false, false), // excludePromoted = false, show all
        sortBy: sort.sortBy,
        sortOrder: sort.sortOrder,
        limit: 20,
        skipPromotionPriority: false, // Ensure Irəli çək listings surface to the top in filtered views
        excludeListingIds: vipSectionListingIds.length > 0 ? vipSectionListingIds : undefined, // Exclude VIP section listings
        onlyRecentlyPromoted: true, // Only show promoted listings that were recently promoted (last 30 days)
        recentlyPromotedDays: 30, // Show promotions from last 30 days
      };
      const response = await getListings(apiFilters);

      const data = response?.data ?? [];
      if (append) {
        setListings(prev => [...(prev ?? []), ...data]);
      } else {
        setListings(data);
      }
      setTotalPages(response.totalPages || 1);
      setTotalCount(response.total || 0);
      setHasMore(page < (response.totalPages || 1));
      setCurrentPage(page);
    } catch (error) {
      console.error('Failed to load listings:', error);
      if (!append) {
        setListings([]);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filter, listingTypeFilter, sortKey, vipSectionListingIds]);

  // Initial load
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    if (vipSectionListingIds.length === 0) didInitialLoadWithEmptyVipRef.current = true;
    loadListings(1);
  }, [loadListings]);

  // When VIP section finishes loading and sets IDs, refetch page 1 so we exclude those listings (avoid duplicates).
  // Only refetch when initial load had empty VIP ids (VIP loaded after Elanlar).
  useEffect(() => {
    if (vipSectionListingIds.length === 0) return;
    if (!didInitialLoadWithEmptyVipRef.current) return;
    didInitialLoadWithEmptyVipRef.current = false;
    loadListings(1);
  }, [vipSectionListingIds, loadListings]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    loadListings(currentPage + 1, true);
  };

  const handleSortChange = (option: SortOption) => {
    const key: SortKey = { sortBy: option.sortBy, sortOrder: option.sortOrder };
    setSortKey(key);
    setShowSortDropdown(false);
    loadedRef.current = false; // Allow reload
    setListings([]); // Clear current listings
    loadListings(1, false, key);
    loadedRef.current = true;
  };

  if (loading && (!listings || listings.length === 0)) {
    return (
      <section className="py-2 sm:py-3 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-3">
            <div className="h-7 w-32 bg-gray-200 rounded animate-pulse" />
            <div className="h-8 w-40 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="w-full min-w-0 bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="bg-gray-200 animate-pulse" style={{ aspectRatio: '4/3' }} />
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="h-6 w-3/4 bg-gray-200 rounded animate-pulse" />
                  <div className="h-5 w-full bg-gray-200 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if ((!listings || listings.length === 0) && !loading) {
    return (
      <section className="py-2 sm:py-3 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-gray-600 text-center py-8">{t('listings.noListingsFound')}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-2 sm:py-3 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with count and sort (bina.az style) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-normal text-gray-900">
              Elanlar
            </h2>
            <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              ({totalCount.toLocaleString('az-AZ')})
            </span>
          </div>

          {/* Sort dropdown (bina.az style) */}
          <div className="relative">
            <Button
              variant="outline"
              onClick={() => setShowSortDropdown(!showSortDropdown)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
              </svg>
              {sortOption.label}
              <svg className={`w-4 h-4 transition-transform ${showSortDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </Button>

            {showSortDropdown && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowSortDropdown(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                  {sortOptions.map((option) => (
                    <Button
                      key={`${option.sortBy}-${option.sortOrder}`}
                      variant="ghost"
                      onClick={() => handleSortChange(option)}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg transition-colors justify-start ${
                        sortOption.sortBy === option.sortBy && sortOption.sortOrder === option.sortOrder
                          ? 'bg-primary-50 text-primary-700 font-medium'
                          : 'text-gray-700'
                      }`}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <ListingGrid
          listings={listings}
          loading={loading}
          loadingMore={loadingMore}
          error={null}
          hasMore={hasMore}
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          onLoadMore={handleLoadMore}
          excludePromoted={false}
          showTitle={false}
        />
      </div>
    </section>
  );
}
