'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingFilters } from '@apartments/shared';
import { ListingCard } from '@/shared/components/listings';
import { buildApiFilters } from '../utils/buildApiFilters';
import { FilterState } from '../types';

interface FilteredPremiumSectionProps {
  filter: FilterState;
  listingTypeFilter: 'sale' | 'rent' | null;
}

/**
 * FilteredPremiumSection Component
 * Displays Premium listings that match current search filters
 * Only shown when filters are applied (homepage with filters)
 * Responsive grid: xs 2, sm 3, md 4, lg 4
 */
export function FilteredPremiumSection({ filter, listingTypeFilter }: FilteredPremiumSectionProps) {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadPremiumListings() {
      try {
        setLoading(true);
        const apiFilters: ListingFilters = {
          ...buildApiFilters(filter, listingTypeFilter, 1),
          limit: 8,
        };
        const response = await getListings(apiFilters);
        const premiumListings = response.data.filter((listing) =>
          listing.promotions?.some(
            (promo) =>
              promo.type === 'featured' &&
              promo.status === 'active' &&
              new Date(promo.startAt) < new Date() &&
              new Date(promo.endAt) > new Date()
          )
        );
        setListings(premiumListings.slice(0, 8));
      } catch (error) {
        console.error('Failed to load Premium listings:', error);
        setListings([]);
      } finally {
        setLoading(false);
      }
    }

    loadPremiumListings();
  }, [filter, listingTypeFilter]);

  if (loading) {
    return (
      <section className="py-4 sm:py-5 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-4">
            <div className="h-7 w-40 bg-gray-200 rounded animate-pulse" />
            <div className="h-6 w-20 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="w-full min-w-0 bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="bg-gray-200 animate-pulse" style={{ aspectRatio: '4/3' }} />
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="h-6 w-3/4 bg-gray-200 rounded animate-pulse" />
                  <div className="h-5 w-full bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 w-2/3 bg-gray-200 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (listings.length === 0) {
    return null;
  }

  const viewMoreParams = new URLSearchParams();
  viewMoreParams.set('promotion', 'premium');
  if (filter.cities && filter.cities.length > 0) {
    filter.cities.forEach((city) => viewMoreParams.append('cities', city));
  }
  if (filter.district) viewMoreParams.set('district', filter.district);
  if (filter.minPrice) viewMoreParams.set('minPrice', filter.minPrice.toString());
  if (filter.maxPrice) viewMoreParams.set('maxPrice', filter.maxPrice.toString());
  if (listingTypeFilter) viewMoreParams.set('listingType', listingTypeFilter);
  if (filter.propertyCategory) viewMoreParams.set('propertyCategory', filter.propertyCategory);

  return (
    <section className="py-4 sm:py-5 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row items-center justify-between gap-3 mb-6">
          <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-premium-start to-premium-end bg-clip-text text-transparent min-w-0 truncate">
            Premium Elanlar
          </h2>
          <Link
            href={`/listings?${viewMoreParams.toString()}`}
            className="flex-shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-premium-text hover:text-premium-start font-semibold text-sm transition-colors"
          >
            Daha çox
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
        <div className="h-1 w-20 rounded-full bg-gradient-premium mb-6" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
          {listings.map((listing) => (
            <div key={listing.id} className="w-full min-w-0 h-full">
              <ListingCard listing={listing} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
