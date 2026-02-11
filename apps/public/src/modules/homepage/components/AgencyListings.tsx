'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getAllAgencyListings } from '@/shared/libs/api';
import { ListingResponse } from '@/lib/apartments-shared';
import { ListingCard } from '@/shared/components/listings';
import { shuffle } from '@/shared/utils';
import { useBreakpointCount } from '@/shared/hooks';

/**
 * AgencyListings Component
 * Displays listings from all agency members on homepage.
 * Single row only: mobile 2, planshet 3, desktop/lg 4 (random items per load).
 */
export function AgencyListings() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false);
  const count = useBreakpointCount();

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function load() {
      try {
        setLoading(true);
        const res = await getAllAgencyListings();
        setListings(shuffle(res.data));
      } catch (e) {
        console.error('Failed to load agency listings:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <section className="py-4 sm:py-5 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-row items-center justify-between gap-3 mb-4 sm:mb-5">
            <div className="h-7 w-40 sm:w-48 bg-gray-200 rounded-lg animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="w-full min-w-0 h-full bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="bg-gray-200 animate-pulse aspect-[3/2] sm:aspect-[4/3]" />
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

  if (listings.length === 0) return null;

  return (
    <section className="py-4 sm:py-5 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row items-center justify-between gap-3 mb-4 sm:mb-5">
          <h2 className="text-lg sm:text-xl font-normal text-gray-900 min-w-0 truncate">Agentliklər</h2>
          <Link
            href="/agencies"
            className="flex-shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-primary-600 hover:text-primary-700 font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 rounded"
          >
            Daha çox
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
          {listings.slice(0, count).map((listing) => (
            <div key={listing.id} className="w-full min-w-0 h-full">
              <ListingCard listing={listing} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
