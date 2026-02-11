'use client';

import { useEffect, useState } from 'react';
import { getFeaturedListings } from '@/shared/libs/api';
import { ListingResponse } from '@/lib/apartments-shared';
import { Carousel } from '@/shared/components/carousel';
import { ListingCard } from '@/shared/components/listings/ListingCard';

export function FeaturedListings() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFeaturedListings() {
      try {
        setLoading(true);
        const data = await getFeaturedListings(12);
        setListings(data);
      } catch (error) {
        console.error('Failed to load featured listings:', error);
      } finally {
        setLoading(false);
      }
    }

    loadFeaturedListings();
  }, []);

  if (loading) {
    return (
      <section className="py-8 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse"></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-64 bg-gray-200 rounded-lg animate-pulse"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (listings.length === 0) {
    return null;
  }

  return (
    <Carousel
      title="Premium elanlar"
      viewMoreLink="/?promotion=true"
      viewMoreText="Daha çox"
    >
      {listings.map((listing) => (
        <div key={listing.id} className="flex-shrink-0 w-[280px] sm:w-[300px]">
          <ListingCard listing={listing} />
        </div>
      ))}
    </Carousel>
  );
}
