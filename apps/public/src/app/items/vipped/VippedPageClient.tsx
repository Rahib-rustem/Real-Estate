'use client';

import { useEffect, useState, useRef, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingFilters, PropertyCategory } from '@/lib/apartments-shared';
import { buildApiFilters } from '@/modules/listings/utils/buildApiFilters';
import { DEFAULT_FILTERS } from '@/modules/listings/constants';
import { FilterState } from '@/modules/listings/types';
import { ListingCard, ListingCardSkeleton } from '@/shared/components/listings';
import { ITEMS_PER_PAGE } from '@/modules/listings/constants';

/**
 * bina.az-style mapping for /items/vipped?city_id=1&category_id=5&leased=false
 * Ordering: VIP first (promotion_priority=1), then Premium (2), then by publishedAt desc.
 * Same logic as bina.az vipped page: only VIP + Premium mixed, no Highlight, no regular.
 */
const BINA_CITY_ID_TO_NAME: Record<string, string> = {
  '1': 'Bakı',
  // Add more as needed: 2: 'Gəncə', etc.
};

const BINA_CATEGORY_ID_TO_FILTER: Record<string, { propertyCategory: PropertyCategory | null; commercialType?: string }> = {
  '1': { propertyCategory: null },
  '2': { propertyCategory: PropertyCategory.NEW_CONSTRUCTION },
  '3': { propertyCategory: PropertyCategory.APARTMENTS },
  '4': { propertyCategory: PropertyCategory.HOUSES },
  '5': { propertyCategory: null }, // Mənzil (both)
  '6': { propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'office' },
  '7': { propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'garage' },
  '8': { propertyCategory: PropertyCategory.LAND },
  '9': { propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'object' },
};

type SortOption = { label: string; sortBy: 'publishedAt' | 'updatedAt' | 'area' | 'price'; sortOrder: 'asc' | 'desc' };
const SORT_OPTIONS: SortOption[] = [
  { label: 'Tarix üzrə', sortBy: 'publishedAt', sortOrder: 'desc' },
  { label: 'Yenilənən üzrə', sortBy: 'updatedAt', sortOrder: 'desc' },
  { label: 'Artan sahə üzrə', sortBy: 'area', sortOrder: 'asc' },
  { label: 'Azalan sahə üzrə', sortBy: 'area', sortOrder: 'desc' },
  { label: 'Artan qiymət üzrə', sortBy: 'price', sortOrder: 'asc' },
  { label: 'Azalan qiymət üzrə', sortBy: 'price', sortOrder: 'desc' },
];

function parseFilterFromSearchParams(searchParams: URLSearchParams): { filter: FilterState; listingTypeFilter: 'sale' | 'rent' | null } {
  const filter: FilterState = { ...DEFAULT_FILTERS };

  // bina.az-style: city_id, category_id, leased
  const cityId = searchParams.get('city_id');
  if (cityId && BINA_CITY_ID_TO_NAME[cityId]) {
    filter.cities = [BINA_CITY_ID_TO_NAME[cityId]];
  }
  const categoryId = searchParams.get('category_id');
  if (categoryId && BINA_CATEGORY_ID_TO_FILTER[categoryId]) {
    const cat = BINA_CATEGORY_ID_TO_FILTER[categoryId];
    filter.propertyCategory = cat.propertyCategory;
    if (cat.commercialType) filter.commercialType = cat.commercialType as 'office' | 'garage' | 'object';
  }
  const leased = searchParams.get('leased');
  const listingTypeFilter: 'sale' | 'rent' | null = leased === 'true' ? 'rent' : leased === 'false' ? 'sale' : 'sale';

  // Native params (override bina.az if present)
  const cities = searchParams.get('cities') || searchParams.getAll('cities')[0];
  if (cities) filter.cities = [cities];
  const pc = searchParams.get('propertyCategory');
  if (pc && Object.values(PropertyCategory).includes(pc as PropertyCategory)) {
    filter.propertyCategory = pc as PropertyCategory;
  }
  const lt = searchParams.get('listingType');
  if (lt === 'rent' || lt === 'sale') {
    filter.listingType = lt;
  }
  const minPrice = searchParams.get('minPrice');
  if (minPrice) filter.minPrice = Number(minPrice);
  const maxPrice = searchParams.get('maxPrice');
  if (maxPrice) filter.maxPrice = Number(maxPrice);

  return { filter, listingTypeFilter: listingTypeFilter ?? 'sale' };
}

function VippedContent() {
  const searchParams = useSearchParams();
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

  const { filter, listingTypeFilter } = parseFilterFromSearchParams(searchParams);

  const loadListings = useCallback(
    async (page: number, append: boolean = false, sort: SortOption = sortOption) => {
      try {
        if (append) setLoadingMore(true);
        else setLoading(true);

        const apiFilters: ListingFilters = {
          ...buildApiFilters(filter, listingTypeFilter, page, false, false),
          sortBy: sort.sortBy,
          sortOrder: sort.sortOrder,
          limit: ITEMS_PER_PAGE,
          vippedOnly: true,
        };
        const response = await getListings(apiFilters);

        if (append) {
          setListings((prev) => [...prev, ...response.data]);
        } else {
          setListings(response.data);
        }
        setTotalPages(response.totalPages || 1);
        setTotalCount(response.total || 0);
        setHasMore(page < (response.totalPages || 1));
        setCurrentPage(page);
      } catch (error) {
        console.error('Failed to load VIP listings:', error);
        if (!append) setListings([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter, listingTypeFilter, sortOption]
  );

  useEffect(() => {
    loadedRef.current = false;
  }, [searchParams.toString()]);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    loadListings(1);
  }, [loadListings]);

  const handleSortChange = (option: SortOption) => {
    setSortOption(option);
    setShowSortDropdown(false);
    loadedRef.current = false;
    setListings([]);
    loadListings(1, false, option);
    loadedRef.current = true;
  };

  if (loading && listings.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-4">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="w-full min-w-0 h-full">
                <ListingCardSkeleton />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-2 sm:py-3">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-vip-start to-vip-end bg-clip-text text-transparent">
              VIP Elanlar
            </h1>
            <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              ({totalCount.toLocaleString('az-AZ')})
            </span>
          </div>
          <div className="relative">
            <button
              onClick={() => setShowSortDropdown(!showSortDropdown)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium text-gray-700"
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
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg ${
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

        {listings.length === 0 && !loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">VIP və Premium elan tapılmadı.</p>
            <Link href="/" className="mt-4 inline-block text-primary-600 hover:underline">
              Ana səhifəyə qayıt
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
              {listings.map((listing) => (
                <div key={listing.id} className="w-full min-w-0 h-full">
                  <ListingCard listing={listing} />
                </div>
              ))}
              {loadingMore &&
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={`skeleton-${i}`} className="w-full min-w-0 h-full">
                    <ListingCardSkeleton />
                  </div>
                ))}
            </div>
            {hasMore && listings.length > 0 && (
              <div className="flex justify-center py-6">
                <button
                  onClick={() => loadListings(currentPage + 1, true)}
                  disabled={loadingMore}
                  className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg hover:bg-primary-800 disabled:opacity-50"
                >
                  {loadingMore ? 'Yüklənir...' : 'Daha çox'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function VippedPageClient() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center">Yüklənir...</div>}>
      <VippedContent />
    </Suspense>
  );
}
