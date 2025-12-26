'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getResidentialComplexes, ResidentialComplex } from '@/shared/libs/api';

export default function ComplexesPage() {
  const [complexes, setComplexes] = useState<ResidentialComplex[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadComplexes() {
      try {
        setLoading(true);
        const data = await getResidentialComplexes();
        setComplexes(data);
      } catch (error) {
        console.error('Failed to load complexes:', error);
      } finally {
        setLoading(false);
      }
    }

    loadComplexes();
  }, []);

  const formatPrice = (price: number) => {
    return Math.round(price)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-6"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-96 bg-white rounded-lg animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Yaşayış kompleksləri</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {complexes.map((complex) => {
            const priceText = complex.priceRangeMin
              ? `${formatPrice(complex.priceRangeMin)}-dən`
              : 'Qiymət müəyyən edilməyib';

            return (
              <Link
                key={complex.id}
                href={`/complexes/${complex.id}`}
                className="bg-white border border-gray-200 rounded-xl hover:shadow-lg transition-shadow overflow-hidden"
              >
                {/* Cover Image */}
                <div className="relative w-full bg-gray-100" style={{ aspectRatio: '460/345' }}>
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
                  {/* Name */}
                  <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">
                    {complex.nameAz || complex.name}
                  </h3>

                  {/* Price */}
                  <div className="text-xl font-bold text-primary-900 mb-2">
                    {priceText}
                  </div>

                  {/* Location */}
                  {complex.address && (
                    <div className="text-sm text-gray-600 mb-2 line-clamp-2">
                      {complex.city && `${complex.city}, `}
                      {complex.district && `${complex.district}, `}
                      {complex.address}
                    </div>
                  )}

                  {/* Developer & Year */}
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                    {complex.developerName && (
                      <span className="line-clamp-1">{complex.developerName}</span>
                    )}
                    {complex.completionYear && (
                      <span className="font-medium">{complex.completionYear}</span>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-sm text-gray-600 pt-3 border-t border-gray-100">
                    {complex.listingCount > 0 && (
                      <div className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                          />
                        </svg>
                        <span>{complex.listingCount} elan</span>
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {complexes.length === 0 && !loading && (
          <div className="text-center py-12">
            <p className="text-gray-500">Heç bir yaşayış kompleksi tapılmadı</p>
          </div>
        )}
      </div>
    </div>
  );
}
