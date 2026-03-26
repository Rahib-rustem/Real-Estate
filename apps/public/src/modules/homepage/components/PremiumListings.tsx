'use client';

import { useEffect, useState, useRef } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getPremiumListings } from '@/shared/libs/api';
import { ListingResponse } from '@/lib/apartments-shared';
import { ListingCard } from '@/shared/components/listings';

/**
 * PremiumListings Component
 * Displays Premium/Featured listings on homepage.
 * Responsive grid: xs 1, sm 3, md 4, lg 4.
 */
export function PremiumListings() {
  const { t } = useI18n();
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function load() {
      try {
        setLoading(true);
        const data = await getPremiumListings(12);
        setListings(data);
      } catch (e) {
        console.error('Failed to load Premium listings:', e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <section className="py-6 sm:py-8 bg-white">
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

  if (listings.length === 0) {
    return (
      <section className="py-4 sm:py-5 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-gray-600 text-center py-8">{t('listings.noListings')}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-4 sm:py-5 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row items-center justify-between gap-3 mb-4 sm:mb-5">
          <h2 className="text-lg sm:text-xl font-normal text-gray-900 min-w-0 truncate">
            {t('listings.premiumListings')}
          </h2>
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
