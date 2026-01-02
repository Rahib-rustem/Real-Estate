'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getFeaturedResidentialComplexes, ResidentialComplex } from '@/shared/libs/api';
import { Carousel } from '@/shared/components/carousel';

function ComplexCard({ complex }: { complex: ResidentialComplex }) {
  // Format price range
  const formatPrice = (price: number) => {
    return Math.round(price)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';
  };

  const priceText = complex.priceRangeMin
    ? `${formatPrice(complex.priceRangeMin)}-dən`
    : 'Qiymət müəyyən edilməyib';

  return (
    <Link
      href={`/complexes/${complex.id}`}
      className="flex-shrink-0 w-[280px] sm:w-[300px] bg-white border border-gray-200 rounded-xl hover:shadow-lg transition-shadow overflow-hidden"
    >
      {/* Complex Cover Image */}
      <div className="relative w-full bg-gray-100" style={{ aspectRatio: '460/345', minHeight: '200px' }}>
        {complex.coverImageUrl ? (
          <img
            src={complex.coverImageUrl}
            alt={complex.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full bg-gradient-to-br from-blue-500 to-blue-600">
            <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Price Range - Large heading */}
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {priceText}
        </h2>

        {/* Complex Name - Subheading */}
        <h3 className="text-base font-semibold text-gray-800 mb-3 line-clamp-2">
          {complex.nameAz || complex.name}
        </h3>

        {/* Developer Name with icon */}
        {complex.developerName && (
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 10 14">
              <path fillRule="evenodd" d="M5.474 6.004h1.78a.466.466 0 0 0 .467-.466V3.685c0-.01 1.858-3.188 1.858-3.188H.421l1.86 3.158-.003 1.882c0 .258.209.466.466.466h1.304s-.178 1.312.395 1.885c.486.487 1.614 1.096 1.484 2.133-.129 1.036-1.134 1.15-1.668.955-.535-.195-1.085-.94-1.264-1.523-.178-.583-.663-1.182-1.1-1.117-.439.066-.341.486-.276.907.064.421.177.955.227 1.604.064.842.81 2.657 2.996 2.657s3.596-1.344 3.596-3.191c0-1.848-2.05-3.006-2.462-3.418s-.502-.713-.502-.89" clipRule="evenodd" />
            </svg>
            <span className="line-clamp-1">{complex.developerName}</span>
          </div>
        )}

        {/* Location with icon */}
        {complex.address && (
          <div className="flex items-start gap-2 text-sm text-gray-600 mb-2">
            <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 10 11">
              <path d="M2.77.606a4.4 4.4 0 0 1 4.523.038c1.377.862 2.215 2.4 2.207 4.055-.032 1.643-.93 3.189-2.052 4.383a12 12 0 0 1-2.16 1.825.8.8 0 0 1-.261.093.5.5 0 0 1-.252-.077 11.9 11.9 0 0 1-3.11-2.942A6.03 6.03 0 0 1 .5 4.616l.003-.177C.562 2.85 1.416 1.4 2.77.606m2.813 2.652a1.5 1.5 0 0 0-1.667.336 1.6 1.6 0 0 0-.334 1.709c.236.586.794.968 1.413.968.405.003.795-.16 1.082-.454.287-.293.448-.692.446-1.107a1.57 1.57 0 0 0-.94-1.452" />
            </svg>
            <span className="line-clamp-2">
              {complex.district && `${complex.district}, `}
              {complex.city && `${complex.city}, `}
              {complex.address}
            </span>
          </div>
        )}

        {/* Completion Year with key icon */}
        {complex.completionYear && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 10 10">
              <path fillRule="evenodd" d="M4.303.977A3.337 3.337 0 1 1 5.47 6.454l-.99.99a.37.37 0 0 1-.263.109h-.328v.328a.37.37 0 0 1-.109.263l-.35.35a.37.37 0 0 1-.262.108H2.84v.328a.37.37 0 0 1-.109.262l-.699.7A.37.37 0 0 1 1.77 10H.371A.37.37 0 0 1 0 9.63v-1.4a.37.37 0 0 1 .109-.261L3.546 4.53A3.34 3.34 0 0 1 4.303.977M6.75 3.25a.865.865 0 1 1 1.224-1.224A.865.865 0 0 1 6.75 3.25" clipRule="evenodd" />
            </svg>
            <span>Təhvil tarixi: {complex.completionYear}</span>
          </div>
        )}
      </div>
    </Link>
  );
}

export function ResidentialComplexes() {
  const [complexes, setComplexes] = useState<ResidentialComplex[]>([]);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(false); // Prevent duplicate calls

  useEffect(() => {
    // Prevent duplicate API calls
    if (loadedRef.current) return;
    loadedRef.current = true;

    async function loadComplexes() {
      try {
        setLoading(true);
        const data = await getFeaturedResidentialComplexes(12);
        setComplexes(data);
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

  if (complexes.length === 0) {
    return null;
  }

  return (
    <div className="bg-white">
      <Carousel
        title="Yaşayış kompleksləri"
        viewMoreLink="/complexes"
        viewMoreText="Daha çox"
      >
        {complexes.map((complex) => (
          <ComplexCard key={complex.id} complex={complex} />
        ))}
      </Carousel>
    </div>
  );
}
