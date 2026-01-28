'use client';

import { useEffect, useState, useRef } from 'react';
import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingFilters } from '@apartments/shared';
import { ListingCard } from '@/shared/components/listings';
import { buildApiFilters } from '../utils/buildApiFilters';
import { FilterState } from '../types';
import { ListingGrid } from './ListingGrid';

interface FilteredRegularSectionProps {
  filter: FilterState;
  listingTypeFilter: 'sale' | 'rent' | null;
}

/**
 * FilteredRegularSection Component
 * Displays regular (non-promoted) listings that match current search filters
 * Only shown when filters are applied, after VIP and Premium sections
 */
export function FilteredRegularSection({ filter, listingTypeFilter }: FilteredRegularSectionProps) {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadRegularListings() {
      try {
        setLoading(true);
        const apiFilters: ListingFilters = {
          ...buildApiFilters(filter, listingTypeFilter, 1, true), // excludePromoted = true
          limit: 20,
        };
        const response = await getListings(apiFilters);
        
        // Filter out any promoted listings that might have slipped through
        const regularListings = response.data.filter((listing) => {
          if (!listing.promotions || listing.promotions.length === 0) {
            return true;
          }
          const now = new Date();
          return !listing.promotions.some(
            (promo) =>
              (promo.type === 'top_placement' || promo.type === 'featured' || promo.type === 'highlight') &&
              promo.status === 'active' &&
              new Date(promo.startAt) < now &&
              new Date(promo.endAt) > now
          );
        });
        
        setListings(regularListings);
        setTotalPages(response.totalPages || 1);
        setTotalCount(regularListings.length);
        setHasMore(1 < (response.totalPages || 1));
        setCurrentPage(1);
      } catch (error) {
        console.error('Failed to load regular listings:', error);
        setListings([]);
      } finally {
        setLoading(false);
      }
    }

    loadRegularListings();
  }, [filter, listingTypeFilter]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    
    try {
      setLoadingMore(true);
      const nextPage = currentPage + 1;
      const apiFilters: ListingFilters = {
        ...buildApiFilters(filter, listingTypeFilter, nextPage, true), // excludePromoted = true
        limit: 20,
      };
      const response = await getListings(apiFilters);
      
      const regularListings = response.data.filter((listing) => {
        if (!listing.promotions || listing.promotions.length === 0) {
          return true;
        }
        const now = new Date();
        return !listing.promotions.some(
          (promo) =>
            (promo.type === 'top_placement' || promo.type === 'featured' || promo.type === 'highlight') &&
            promo.status === 'active' &&
            new Date(promo.startAt) < now &&
            new Date(promo.endAt) > now
        );
      });
      
      setListings(prev => [...prev, ...regularListings]);
      setTotalPages(response.totalPages || 1);
      setHasMore(nextPage < (response.totalPages || 1));
      setCurrentPage(nextPage);
    } catch (error) {
      console.error('Failed to load more regular listings:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  if (loading && listings.length === 0) {
    return null; // Don't show section while loading initial data
  }

  if (listings.length === 0 && !loading) {
    return null; // Don't show section if no regular listings
  }

  return (
    <section className="py-4 sm:py-5 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
            Elanlar
          </h2>
          <div className="h-1 w-20 rounded-full bg-gray-300" />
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
          excludePromoted={true}
        />
      </div>
    </section>
  );
}
