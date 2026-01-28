'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingFilters } from '@apartments/shared';
import { buildApiFilters } from '../utils/buildApiFilters';
import { FilterState } from '../types';
import { ListingGrid } from './ListingGrid';

interface FilteredRegularSectionProps {
  filter: FilterState;
  listingTypeFilter: 'sale' | 'rent' | null;
}

type SortOption = {
  label: string;
  sortBy: 'publishedAt' | 'area' | 'price';
  sortOrder: 'asc' | 'desc';
};

const SORT_OPTIONS: SortOption[] = [
  { label: 'Tarix üzrə', sortBy: 'publishedAt', sortOrder: 'desc' },
  { label: 'Artan sahə üzrə', sortBy: 'area', sortOrder: 'asc' },
  { label: 'Azalan sahə üzrə', sortBy: 'area', sortOrder: 'desc' },
  { label: 'Artan qiymət üzrə', sortBy: 'price', sortOrder: 'asc' },
  { label: 'Azalan qiymət üzrə', sortBy: 'price', sortOrder: 'desc' },
];

/**
 * FilteredRegularSection Component (bina.az style - "Elanlar" section)
 * Displays ALL listings (VIP, Premium, Highlight, Regular) mixed together.
 * 
 * Current ordering: Promotion priority first (VIP=1, Premium=2, Highlight=3, Regular=4), 
 * then by user-selected sort (publishedAt DESC by default = most recent first).
 * 
 * TODO: Investigate bina.az's exact ordering logic for Elanlar section.
 * They show all types mixed but the exact ordering algorithm needs verification.
 * 
 * Includes sort options: Tarix (Date), Sahə (Area), Qiymət (Price) - ascending/descending
 */
export function FilteredRegularSection({ filter, listingTypeFilter }: FilteredRegularSectionProps) {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [sortOption, setSortOption] = useState<SortOption>(SORT_OPTIONS[0]);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const loadedRef = useRef(false);

  const loadListings = useCallback(async (page: number, append: boolean = false, sort: SortOption = sortOption) => {
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      // bina.az style: Show ALL listings (including promoted) with priority ordering
      // NOT using excludePromoted - backend handles priority sorting
      const apiFilters: ListingFilters = {
        ...buildApiFilters(filter, listingTypeFilter, page, false, false), // excludePromoted = false
        sortBy: sort.sortBy,
        sortOrder: sort.sortOrder,
        limit: 20,
      };
      const response = await getListings(apiFilters);

      if (append) {
        setListings(prev => [...prev, ...response.data]);
      } else {
        setListings(response.data);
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
  }, [filter, listingTypeFilter, sortOption]);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    loadListings(1);
  }, [loadListings]);

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return;
    loadListings(currentPage + 1, true);
  };

  const handleSortChange = (option: SortOption) => {
    setSortOption(option);
    setShowSortDropdown(false);
    loadedRef.current = false; // Allow reload
    setListings([]); // Clear current listings
    loadListings(1, false, option);
    loadedRef.current = true;
  };

  if (loading && listings.length === 0) {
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

  if (listings.length === 0 && !loading) {
    return null;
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
            <button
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
            </button>

            {showSortDropdown && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowSortDropdown(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                  {SORT_OPTIONS.map((option) => (
                    <button
                      key={`${option.sortBy}-${option.sortOrder}`}
                      onClick={() => handleSortChange(option)}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg transition-colors ${
                        sortOption.sortBy === option.sortBy && sortOption.sortOrder === option.sortOrder
                          ? 'bg-primary-50 text-primary-700 font-medium'
                          : 'text-gray-700'
                      }`}
                    >
                      {option.label}
                    </button>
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
