'use client';

import { useEffect, useState, useRef } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import Link from 'next/link';
import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingFilters, PromotionType } from '@/lib/apartments-shared';
import { ListingCard } from '@/shared/components/listings';
import { buildApiFilters } from '../utils/buildApiFilters';
import { FilterState } from '../types';
import { useVIPSectionContext } from '../contexts/VIPSectionContext';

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
  const { t } = useI18n();
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const { setVipSectionListingIds } = useVIPSectionContext();

  useEffect(() => {
    // bina.az behavior: VIP section randomizes on each page reload
    // Remove loadedRef to allow fresh fetch on each mount (page reload)
    async function loadVIPListings() {
      try {
        setLoading(true);
        // bina.az VIP section: Fetch MORE listings (20-30) and randomly select 8
        // This ensures different listings appear on each page reload (rotation/fair exposure)
        // Order by publishedAt DESC (most recent first) - NOT by promotion priority
        const vipFilters: ListingFilters = {
          ...buildApiFilters(filter, listingTypeFilter, 1, false, false, PromotionType.TOP_PLACEMENT),
          limit: 15, // Fetch more to have pool for randomization
          sortBy: 'publishedAt', // Order by published date, not promotion priority
          sortOrder: 'desc',
          skipPromotionPriority: true, // Mix VIP and Premium by date, not priority
        };
        const premiumFilters: ListingFilters = {
          ...buildApiFilters(filter, listingTypeFilter, 1, false, false, PromotionType.FEATURED),
          limit: 15, // Fetch more to have pool for randomization
          sortBy: 'publishedAt', // Order by published date, not promotion priority
          sortOrder: 'desc',
          skipPromotionPriority: true, // Mix VIP and Premium by date, not priority
        };

        const [vipResponse, premiumResponse] = await Promise.all([
          getListings(vipFilters),
          getListings(premiumFilters),
        ]);

        // Combine VIP and Premium listings, remove duplicates
        const seenIds = new Set<string>();
        const allListings: ListingResponse[] = [];

        // Add all VIP listings
        for (const listing of vipResponse.data) {
          if (!seenIds.has(listing.id)) {
            seenIds.add(listing.id);
            allListings.push(listing);
          }
        }

        // Add all Premium listings
        for (const listing of premiumResponse.data) {
          if (!seenIds.has(listing.id)) {
            seenIds.add(listing.id);
            allListings.push(listing);
          }
        }

        let selectedListings: ListingResponse[] = allListings;

        if (allListings.length > 8) {
          // bina.az behavior: Randomize/rotate the listings shown when there are many
          // Shuffle array using Fisher-Yates algorithm
          const shuffled = [...allListings];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }

          // Take first 8 listings from shuffled array
          selectedListings = shuffled.slice(0, 8);
        }

        setListings(selectedListings);
        
        // Share listing IDs with Elanlar section to prevent duplicates
        const listingIds = selectedListings.map(l => l.id);
        setVipSectionListingIds(listingIds);
      } catch (error) {
        console.error('Failed to load VIP listings:', error);
        setListings([]);
        setVipSectionListingIds([]);
      } finally {
        setLoading(false);
      }
    }

    loadVIPListings();
  }, [filter, listingTypeFilter, setVipSectionListingIds]);

  if (loading) {
    return (
      <section className="py-2 sm:py-3 bg-white">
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
    <section className="py-2 sm:py-3 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row items-center justify-between gap-3 mb-3">
          <h2 className="text-lg sm:text-xl font-normal text-gray-900 min-w-0 truncate">
            {t('listings.vipListings')}
          </h2>
          <Link
            href={`/items/vipped${viewMoreParams.toString() ? `?${viewMoreParams.toString()}` : ''}`}
            className="flex-shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-vip-text hover:text-vip-start font-semibold text-sm transition-colors"
          >
            {t('common.seeMore')}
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
