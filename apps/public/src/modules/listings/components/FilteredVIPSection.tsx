'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingFilters, PromotionType } from '@apartments/shared';
import { ListingCard } from '@/shared/components/listings';
import { buildApiFilters } from '../utils/buildApiFilters';
import { FilterState } from '../types';

interface FilteredVIPSectionProps {
  filter: FilterState;
  listingTypeFilter: 'sale' | 'rent' | null;
}

/**
 * FilteredVIPSection Component (bina.az style)
 * Displays "VIP Elanlar" with VIP (TOP_PLACEMENT) + Premium (FEATURED) listings MIXED together.
 * This matches bina.az behavior where VIP section shows both VIP and Premium combined.
 * Uses server-side filtering via promotionType parameter for efficiency.
 * Only shown when filters are applied (homepage with filters)
 * Responsive grid: xs 2, sm 3, md 4, lg 4
 */
export function FilteredVIPSection({ filter, listingTypeFilter }: FilteredVIPSectionProps) {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadVIPListings() {
      try {
        setLoading(true);
        // Fetch both VIP and Premium listings with filters applied (bina.az style)
        const vipFilters: ListingFilters = {
          ...buildApiFilters(filter, listingTypeFilter, 1, false, false, PromotionType.TOP_PLACEMENT),
          limit: 6,
        };
        const premiumFilters: ListingFilters = {
          ...buildApiFilters(filter, listingTypeFilter, 1, false, false, PromotionType.FEATURED),
          limit: 6,
        };

        const [vipResponse, premiumResponse] = await Promise.all([
          getListings(vipFilters),
          getListings(premiumFilters),
        ]);

        // Mix VIP and Premium listings, remove duplicates, limit to 8
        const seenIds = new Set<string>();
        const mixedListings: ListingResponse[] = [];

        // Interleave VIP and Premium for mixed display
        const maxLength = Math.max(vipResponse.data.length, premiumResponse.data.length);
        for (let i = 0; i < maxLength && mixedListings.length < 8; i++) {
          if (i < vipResponse.data.length && !seenIds.has(vipResponse.data[i].id)) {
            seenIds.add(vipResponse.data[i].id);
            mixedListings.push(vipResponse.data[i]);
          }
          if (i < premiumResponse.data.length && !seenIds.has(premiumResponse.data[i].id) && mixedListings.length < 8) {
            seenIds.add(premiumResponse.data[i].id);
            mixedListings.push(premiumResponse.data[i]);
          }
        }

        setListings(mixedListings);
      } catch (error) {
        console.error('Failed to load VIP listings:', error);
        setListings([]);
      } finally {
        setLoading(false);
      }
    }

    loadVIPListings();
  }, [filter, listingTypeFilter]);

  if (loading) {
    return (
      <section className="py-2 sm:py-3 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-3">
            <div className="h-7 w-32 bg-gray-200 rounded animate-pulse" />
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
  if (filter.cities && filter.cities.length > 0) {
    filter.cities.forEach((city) => viewMoreParams.append('cities', city));
  }
  if (filter.district) viewMoreParams.set('district', filter.district);
  if (filter.minPrice != null) viewMoreParams.set('minPrice', filter.minPrice.toString());
  if (filter.maxPrice != null) viewMoreParams.set('maxPrice', filter.maxPrice.toString());
  if (listingTypeFilter) viewMoreParams.set('listingType', listingTypeFilter);
  if (filter.propertyCategory) viewMoreParams.set('propertyCategory', filter.propertyCategory);

  return (
    <section className="py-2 sm:py-3 bg-gray-50 border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row items-center justify-between gap-3 mb-3">
          <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-vip-start to-vip-end bg-clip-text text-transparent min-w-0 truncate">
            VIP Elanlar
          </h2>
          <Link
            href={`/items/vipped${viewMoreParams.toString() ? `?${viewMoreParams.toString()}` : ''}`}
            className="flex-shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-vip-text hover:text-vip-start font-semibold text-sm transition-colors"
          >
            Daha çox
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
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
