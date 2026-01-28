'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getVIPListings, getPremiumListings } from '@/shared/libs/api';
import { ListingResponse } from '@apartments/shared';
import { ListingCard } from '@/shared/components/listings';

/**
 * VIPListings Component (bina.az style)
 * Displays "VIP Elanlar" section with VIP (TOP_PLACEMENT) + Premium (FEATURED) listings MIXED together.
 * This matches bina.az behavior where VIP section shows both VIP and Premium listings combined.
 * Responsive grid: xs 2, sm 3, md 4, lg 4.
 */
export function VIPListings() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function load() {
      try {
        setLoading(true);
        // Fetch both VIP and Premium listings and mix them together (bina.az style)
        const [vipData, premiumData] = await Promise.all([
          getVIPListings(8),
          getPremiumListings(8),
        ]);

        // Mix VIP and Premium listings, remove duplicates, limit to 12
        const seenIds = new Set<string>();
        const mixedListings: ListingResponse[] = [];

        // Interleave VIP and Premium for mixed display
        const maxLength = Math.max(vipData.length, premiumData.length);
        for (let i = 0; i < maxLength && mixedListings.length < 12; i++) {
          if (i < vipData.length && !seenIds.has(vipData[i].id)) {
            seenIds.add(vipData[i].id);
            mixedListings.push(vipData[i]);
          }
          if (i < premiumData.length && !seenIds.has(premiumData[i].id) && mixedListings.length < 12) {
            seenIds.add(premiumData[i].id);
            mixedListings.push(premiumData[i]);
          }
        }

        setListings(mixedListings);
      } catch (e) {
        console.error('Failed to load VIP listings:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <section className="py-6 sm:py-8 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-row items-center justify-between gap-3 mb-4 sm:mb-5">
            <div className="h-7 w-40 sm:w-48 bg-gray-200 rounded-lg animate-pulse" />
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

  if (listings.length === 0) return null;

  return (
    <section className="py-4 sm:py-5 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row items-center justify-between gap-3 mb-4 sm:mb-5">
          <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-vip-start to-vip-end bg-clip-text text-transparent min-w-0 truncate">
            VIP Elanlar
          </h2>
          <Link
            href="/listings?promotion=vip"
            className="flex-shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-vip-text hover:text-vip-start font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-vip-start focus:ring-offset-2 rounded"
          >
            Daha çox
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
        <div className="h-1 w-20 rounded-full bg-gradient-vip mb-4 sm:mb-5" />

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
