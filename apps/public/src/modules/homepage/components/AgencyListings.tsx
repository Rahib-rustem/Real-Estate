'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getAllAgencyListings } from '@/shared/libs/api';
import { ListingResponse } from '@apartments/shared';
import { Carousel } from '@/shared/components/carousel';
import { ListingCard } from '@/shared/components/listings';

export function AgencyListings() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false); // Prevent duplicate calls

  useEffect(() => {
    // Prevent duplicate API calls
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadAgencyListings() {
      try {
        setLoading(true);
        const response = await getAllAgencyListings();
        setListings(response.data);
      } catch (error) {
        console.error('Failed to load agency listings:', error);
      } finally {
        setLoading(false);
      }
    }

    loadAgencyListings();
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
              <div key={i} className="h-64 bg-white rounded-lg animate-pulse"></div>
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
    <div className="bg-gray-50">
      <Carousel
        title="Agentliklər"
        viewMoreLink="/agencies"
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
