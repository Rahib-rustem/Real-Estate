'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getFeaturedListings, ListingResponse } from '@/shared/libs/api';
import { ListingCard } from '@/shared/components/listings';

export function PremiumListings() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPremiumListings() {
      try {
        setLoading(true);
        const data = await getFeaturedListings(16); // Show 16 premium listings in multi-row grid
        setListings(data);
      } catch (error) {
        console.error('Failed to load premium listings:', error);
      } finally {
        setLoading(false);
      }
    }

    loadPremiumListings();
  }, []);

  if (loading) {
    return (
      <section className="py-8 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse"></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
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
    <section className="py-8 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Premium elanlar</h2>
          <Link
            href="/promotions"
            className="text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
          >
            Daha çox
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        {/* Multi-row Grid Layout - like regular listings, NOT a carousel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </div>
    </section>
  );
}
