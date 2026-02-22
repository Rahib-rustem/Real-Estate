'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getFeaturedResidentialComplexes, ResidentialComplex } from '@/shared/libs/api';
import { OptimizedImage } from '@/shared/components/OptimizedImage';
import { shuffle } from '@/shared/utils';
import { useBreakpointCount } from '@/shared/hooks';

function ComplexCard({ complex }: { complex: ResidentialComplex }) {
  const formatPrice = (price: number) =>
    Math.round(price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';

  const priceText = complex.priceRangeMin
    ? `${formatPrice(complex.priceRangeMin)}-dən`
    : 'Qiymət müəyyən edilməyib';

  return (
    <Link
      href={`/complexes/${complex.id}`}
      className="group block w-full min-w-0 h-full bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:border-gray-300 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
    >
      <div className="h-full flex flex-col">
        {/* Image: shorter on mobile (3/2), 4/3 on tablet+ */}
        <div className="relative w-full flex-shrink-0 bg-gray-100 overflow-hidden aspect-[3/2] sm:aspect-[4/3]">
          {complex.coverImageUrl ? (
            <OptimizedImage
              src={complex.coverImageUrl}
              alt={complex.nameAz || complex.name}
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-400 to-gray-500">
              <svg className="w-12 h-12 sm:w-14 sm:h-14 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4 md:p-5">
          {/* Price: slightly reduced (mobile 14px → tablet 16px → desktop 18px) */}
          <p className="text-sm sm:text-base md:text-lg font-bold text-gray-900 mb-1 sm:mb-1.5 flex-shrink-0">{priceText}</p>
          {/* Name: mobile single line + ..., tablet+ 2 lines */}
          <h3 className="text-xs sm:text-sm font-semibold text-gray-800 mb-1.5 sm:mb-2 min-w-0 line-clamp-1 sm:line-clamp-2">
            {complex.nameAz || complex.name}
          </h3>

          <div className="space-y-1 sm:space-y-1.5 text-[11px] sm:text-xs text-gray-600 min-w-0 flex-1">
            {complex.developerName && (
              <div className="flex items-center gap-2 min-w-0">
                <svg className="flex-shrink-0 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <span className="truncate">{complex.developerName}</span>
              </div>
            )}
            {complex.city && (
              <div className="flex items-center gap-2 min-w-0">
                <svg className="flex-shrink-0 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="truncate">{complex.city}</span>
              </div>
            )}
            {(complex.district || complex.address) && (
              <div className="flex items-center gap-2 min-w-0">
                <svg className="flex-shrink-0 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <span className="truncate">
                  {[complex.district, complex.address].filter(Boolean).join(', ')}
                </span>
              </div>
            )}
            {complex.completionYear && (
              <div className="flex items-center gap-2">
                <svg className="flex-shrink-0 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{complex.completionYear}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function ComplexCardSkeleton() {
  return (
    <div className="w-full min-w-0 h-full bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
      <div className="w-full flex-shrink-0 bg-gray-200 animate-pulse aspect-[3/2] sm:aspect-[4/3]" />
      <div className="flex-1 flex flex-col min-h-0 p-3 sm:p-4 md:p-5 space-y-1.5 sm:space-y-2">
        <div className="h-3.5 sm:h-4 w-3/4 bg-gray-200 rounded animate-pulse flex-shrink-0" />
        <div className="h-2.5 sm:h-3 w-full bg-gray-200 rounded animate-pulse" />
        <div className="h-2.5 sm:h-3 w-2/3 bg-gray-200 rounded animate-pulse" />
        <div className="h-2.5 sm:h-3 w-1/2 bg-gray-200 rounded animate-pulse" />
      </div>
    </div>
  );
}

export function ResidentialComplexes() {
  const [complexes, setComplexes] = useState<ResidentialComplex[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false);
  const count = useBreakpointCount();

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadComplexes() {
      try {
        setLoading(true);
        const data = await getFeaturedResidentialComplexes(); // dynamic count, random from API
        setComplexes(shuffle(data));
      } catch (error) {
        console.error('Failed to load residential complexes:', error);
      } finally {
        setLoading(false);
      }
    }

    loadComplexes();
  }, []);

  if (loading) {
    return (
      <section className="py-4 sm:py-5 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-row items-center justify-between gap-3 mb-4 sm:mb-5">
            <div className="h-7 w-48 sm:w-56 bg-gray-200 rounded-lg animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {Array.from({ length: count }).map((_, i) => (
              <div key={i} className="w-full min-w-0 h-full">
                <ComplexCardSkeleton />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (complexes.length === 0) return null;

  return (
    <section className="py-4 sm:py-5 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-row items-center justify-between gap-3 mb-4 sm:mb-5">
          <h2 className="text-lg sm:text-xl font-normal text-gray-900 min-w-0 truncate">Yaşayış kompleksləri</h2>
          <Link
            href="/complexes"
            className="flex-shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-primary-600 hover:text-primary-700 font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 rounded"
          >
            Daha çox
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
          {complexes.slice(0, count).map((complex) => (
            <div key={complex.id} className="w-full min-w-0 h-full">
              <ComplexCard complex={complex} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
