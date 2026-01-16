'use client';

import { useEffect, useState, useRef } from 'react';
import { getPremiumListings } from '@/shared/libs/api';
import { ListingResponse } from '@apartments/shared';
import { Carousel } from '@/shared/components/carousel';
import { ListingCard } from '@/shared/components/listings';

/**
 * PremiumListings Component
 * Displays Premium listings (FEATURED promotions) on homepage
 * Shows listings with active Premium/Featured promotions in a carousel
 */
export function PremiumListings() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false); // Prevent duplicate calls

  useEffect(() => {
    // Prevent duplicate API calls in React StrictMode
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadPremiumListings() {
      try {
        setLoading(true);
        const data = await getPremiumListings(12);
        setListings(data);
      } catch (error) {
        console.error('Failed to load Premium listings:', error);
      } finally {
        setLoading(false);
      }
    }

    loadPremiumListings();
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
              <div key={i} className="h-80 bg-white rounded-lg animate-pulse"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Don't render section if no Premium listings
  if (listings.length === 0) {
    return null;
  }

  return (
    <div className="bg-white">
      <Carousel
        title="Premium Elanlar"
        viewMoreLink="/listings?promotion=premium"
        viewMoreText="Daha çox"
        sectionType="premium"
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
