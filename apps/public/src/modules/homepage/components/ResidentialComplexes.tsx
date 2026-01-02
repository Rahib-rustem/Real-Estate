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

        {/* Address Information - Multiple rows with icons */}
        <div className="space-y-1.5">
          {/* Developer/Complex Name with building icon */}
          {complex.developerName && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="14" fill="none" viewBox="0 0 10 14">
                  <path fill="#98918A" fillRule="evenodd" d="M5.474 6.004h1.78a.466.466 0 0 0 .467-.466V3.685c0-.01 1.858-3.188 1.858-3.188H.421l1.86 3.158-.003 1.882c0 .258.209.466.466.466h1.304s-.178 1.312.395 1.885c.486.487 1.614 1.096 1.484 2.133-.129 1.036-1.134 1.15-1.668.955-.535-.195-1.085-.94-1.264-1.523-.178-.583-.663-1.182-1.1-1.117-.439.066-.341.486-.276.907.064.421.177.955.227 1.604.064.842.81 2.657 2.996 2.657s3.596-1.344 3.596-3.191c0-1.848-2.05-3.006-2.462-3.418s-.502-.713-.502-.89" clipRule="evenodd" />
                </svg>
              </div>
              <span className="line-clamp-1">{complex.developerName}</span>
            </div>
          )}

          {/* City with location pin icon */}
          {complex.city && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="11" fill="none" viewBox="0 0 10 11">
                  <path fill="#98918A" d="M2.77.606a4.4 4.4 0 0 1 4.523.038c1.377.862 2.215 2.4 2.207 4.055-.032 1.643-.93 3.189-2.052 4.383a12 12 0 0 1-2.16 1.825.8.8 0 0 1-.261.093.5.5 0 0 1-.252-.077 11.9 11.9 0 0 1-3.11-2.942A6.03 6.03 0 0 1 .5 4.616l.003-.177C.562 2.85 1.416 1.4 2.77.606m2.813 2.652a1.5 1.5 0 0 0-1.667.336 1.6 1.6 0 0 0-.334 1.709c.236.586.794.968 1.413.968.405.003.795-.16 1.082-.454.287-.293.448-.692.446-1.107a1.57 1.57 0 0 0-.94-1.452" />
                </svg>
              </div>
              <span className="line-clamp-1">{complex.city}</span>
            </div>
          )}

          {/* District with area icon */}
          {complex.district && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="8" fill="none" viewBox="0 0 17 8">
                  <path fill="#98918A" d="M11 .95a.7.7 0 0 0-.6.39L8.47 4.87l1.01 1.85c.1.16.25.27.42.3l.15.03a.7.7 0 0 0 .6-.39l2.92-5.34a.7.7 0 0 1 .45-.35 1 1 0 0 1 .15-.01H11ZM7.04 7.03a.7.7 0 0 0 .42-.3l1-1.86-1.92-3.53a.7.7 0 0 0-.58-.39c-.05 0-.09 0-.13.02a.72.72 0 0 0-.42.3l-1.03 1.9 1.9 3.5a.7.7 0 0 0 .6.38z" />
                  <path fill="#98918A" d="M16.86 5.13 14.8 1.34a.7.7 0 0 0-.6-.38h-.02l-.15.01a.74.74 0 0 0-.45.34l-.98 1.8 1.76 3.22c.35.65 1.2.9 1.89.56a1.3 1.3 0 0 0 .62-1.76ZM5.63.95H2.82a.7.7 0 0 0-.6.39L.13 5.14A1.3 1.3 0 0 0 .76 6.9c.68.34 1.53.08 1.89-.57l1.6-2.91L5.4 1.28c.1-.16.25-.27.42-.31l.15-.02h-.35Zm4.42 6.1c-.05 0-.1 0-.15-.02a.7.7 0 0 1-.42-.3l-1-1.86-1.02 1.85a.7.7 0 0 1-.42.3.6.6 0 0 1-.15.03z" />
                </svg>
              </div>
              <span className="line-clamp-1">{complex.district}{complex.address ? `, ${complex.address}` : ''}</span>
            </div>
          )}

          {/* Address only (if no district) */}
          {!complex.district && complex.address && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="8" fill="none" viewBox="0 0 17 8">
                  <path fill="#98918A" d="M11 .95a.7.7 0 0 0-.6.39L8.47 4.87l1.01 1.85c.1.16.25.27.42.3l.15.03a.7.7 0 0 0 .6-.39l2.92-5.34a.7.7 0 0 1 .45-.35 1 1 0 0 1 .15-.01H11ZM7.04 7.03a.7.7 0 0 0 .42-.3l1-1.86-1.92-3.53a.7.7 0 0 0-.58-.39c-.05 0-.09 0-.13.02a.72.72 0 0 0-.42.3l-1.03 1.9 1.9 3.5a.7.7 0 0 0 .6.38z" />
                  <path fill="#98918A" d="M16.86 5.13 14.8 1.34a.7.7 0 0 0-.6-.38h-.02l-.15.01a.74.74 0 0 0-.45.34l-.98 1.8 1.76 3.22c.35.65 1.2.9 1.89.56a1.3 1.3 0 0 0 .62-1.76ZM5.63.95H2.82a.7.7 0 0 0-.6.39L.13 5.14A1.3 1.3 0 0 0 .76 6.9c.68.34 1.53.08 1.89-.57l1.6-2.91L5.4 1.28c.1-.16.25-.27.42-.31l.15-.02h-.35Zm4.42 6.1c-.05 0-.1 0-.15-.02a.7.7 0 0 1-.42-.3l-1-1.86-1.02 1.85a.7.7 0 0 1-.42.3.6.6 0 0 1-.15.03z" />
                </svg>
              </div>
              <span className="line-clamp-1">{complex.address}</span>
            </div>
          )}

          {/* Completion Year with key icon */}
          {complex.completionYear && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" fill="none" viewBox="0 0 10 10">
                  <path fill="#98918A" fillRule="evenodd" d="M4.303.977A3.337 3.337 0 1 1 5.47 6.454l-.99.99a.37.37 0 0 1-.263.109h-.328v.328a.37.37 0 0 1-.109.263l-.35.35a.37.37 0 0 1-.262.108H2.84v.328a.37.37 0 0 1-.109.262l-.699.7A.37.37 0 0 1 1.77 10H.371A.37.37 0 0 1 0 9.63v-1.4a.37.37 0 0 1 .109-.261L3.546 4.53A3.34 3.34 0 0 1 4.303.977M6.75 3.25a.865.865 0 1 1 1.224-1.224A.865.865 0 0 1 6.75 3.25" clipRule="evenodd" />
                </svg>
              </div>
              <span>{complex.completionYear}</span>
            </div>
          )}
        </div>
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
