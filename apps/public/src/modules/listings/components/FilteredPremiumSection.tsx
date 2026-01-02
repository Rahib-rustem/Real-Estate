'use client';

import { useEffect, useState, useRef } from 'react';
import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingFilters } from '@apartments/shared';
import { Carousel } from '@/shared/components/carousel';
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
 * Only shown when filters are applied (not on homepage)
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
        // Build filters with promotion type filter for Premium
        const apiFilters: ListingFilters = {
          ...buildApiFilters(filter, listingTypeFilter, 1),
          limit: 8, // Limit to 8 Premium listings
        };

        // Get all listings and filter for Premium
        const response = await getListings(apiFilters);
        
        // Filter for Premium listings (featured promotion)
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

  // Don't render if no Premium listings
  if (loading) {
    return (
      <section className="py-6 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-4">
            <div className="h-7 w-40 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-6 w-20 bg-gray-200 rounded animate-pulse"></div>
          </div>
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex-shrink-0 w-[280px] h-80 bg-white rounded-lg animate-pulse"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (listings.length === 0) {
    return null;
  }

  // Build view more link with current filters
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
    <div className="bg-white border-b border-gray-200">
      <Carousel
        title="Premium Elanlar"
        viewMoreLink={`/listings?${viewMoreParams.toString()}`}
        viewMoreText="Daha çox"
      >
        {listings.map((listing) => (
          <div key={listing.id} className="flex-shrink-0 w-[280px] sm:w-[300px]">
            <ListingCard listing={listing} />
          </div>
        ))}
      </Carousel>
    </div>
  );
}

