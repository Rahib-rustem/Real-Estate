'use client';

import { useEffect, useState, useRef } from 'react';
import { getVIPListings } from '@/shared/libs/api';
import { ListingResponse } from '@apartments/shared';
import { Carousel } from '@/shared/components/carousel';
import { ListingCard } from '@/shared/components/listings';

/**
 * VIPListings Component
 * Displays VIP listings (TOP_PLACEMENT promotions) on homepage
 * Shows listings with active VIP promotions in a carousel
 */
export function VIPListings() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false); // Prevent duplicate calls

  useEffect(() => {
    // Prevent duplicate API calls in React StrictMode
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadVIPListings() {
      try {
        setLoading(true);
        const data = await getVIPListings(12);
        setListings(data);
      } catch (error) {
        console.error('Failed to load VIP listings:', error);
      } finally {
        setLoading(false);
      }
    }

    loadVIPListings();
  }, []);

  if (loading) {
    return (
      <section className="py-8 bg-gray-50">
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

  // Don't render section if no VIP listings
  if (listings.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-50">
      <Carousel
        title="VIP Elanlar"
        viewMoreLink="/listings?promotion=vip"
        viewMoreText="Daha çox"
        sectionType="vip"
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
