'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getResidentialComplexes, ResidentialComplex } from '@/shared/libs/api';

type SortOption = 'pricePerM2' | 'totalPrice' | 'date';

export default function ComplexesPage() {
  const [complexes, setComplexes] = useState<ResidentialComplex[]>([]);
  const [filteredComplexes, setFilteredComplexes] = useState<ResidentialComplex[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('totalPrice');

  useEffect(() => {
    async function loadComplexes() {
      try {
        setLoading(true);
        const data = await getResidentialComplexes();
        setComplexes(data);
        setFilteredComplexes(data);
      } catch (error) {
        console.error('Failed to load complexes:', error);
      } finally {
        setLoading(false);
      }
    }

    loadComplexes();
  }, []);

  useEffect(() => {
    let filtered = [...complexes];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (complex) =>
          (complex.nameAz || complex.name)?.toLowerCase().includes(query) ||
          complex.developerName?.toLowerCase().includes(query) ||
          complex.address?.toLowerCase().includes(query) ||
          complex.city?.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'pricePerM2':
          const aPricePerM2 = a.priceRangeMin && a.priceRangeMax ? (a.priceRangeMin + a.priceRangeMax) / 2 : a.priceRangeMin || 0;
          const bPricePerM2 = b.priceRangeMin && b.priceRangeMax ? (b.priceRangeMin + b.priceRangeMax) / 2 : b.priceRangeMin || 0;
          return aPricePerM2 - bPricePerM2;
        case 'totalPrice':
          return (a.priceRangeMin || 0) - (b.priceRangeMin || 0);
        case 'date':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default:
          return 0;
      }
    });

    setFilteredComplexes(filtered);
  }, [complexes, searchQuery, sortBy]);

  const formatPrice = (price: number) => {
    return Math.round(price)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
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
        {/* Header with Search and Filters */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Yaşayış kompleksləri</h1>
            
            <div className="flex items-center gap-4">
              {/* Search Bar */}
              <div className="relative flex-1 md:flex-initial md:w-80">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Yaşayış kompleksini qeyd edin"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Filter Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSortBy('pricePerM2')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    sortBy === 'pricePerM2'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  1 m² qiyməti
                </button>
                <button
                  onClick={() => setSortBy('totalPrice')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    sortBy === 'totalPrice'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Ümumi qiymət
                </button>
                <button
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  Xəritədə baxmaq
                </button>
                <button
                  onClick={() => setSortBy('date')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                    sortBy === 'date'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  Tarix üzrə
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Complexes Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredComplexes.map((complex) => {
            const priceText = complex.priceRangeMin
              ? `${formatPrice(complex.priceRangeMin)}m-dən`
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
                  {/* Price */}
                  <div className="text-xl font-bold text-gray-900 mb-2">
                    {priceText}
                  </div>

                  {/* Name */}
                  <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">
                    {complex.nameAz || complex.name}
                  </h3>

                  {/* Developer/Project */}
                  {complex.developerName && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                      <span className="line-clamp-1">{complex.developerName}</span>
                    </div>
                  )}

                  {/* Location */}
                  {complex.address && (
                    <div className="flex items-start gap-2 text-sm text-gray-600 mb-2">
                      <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span className="line-clamp-2">
                        {complex.city && `${complex.city}, `}
                        {complex.district && `${complex.district}, `}
                        {complex.address}
                      </span>
                    </div>
                  )}

                  {/* Completion Date */}
                  {complex.completionYear && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                      <span className="font-medium">{complex.completionYear}</span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {filteredComplexes.length === 0 && !loading && (
          <div className="text-center py-12 bg-white rounded-lg">
            <p className="text-gray-500">Heç bir yaşayış kompleksi tapılmadı</p>
          </div>
        )}
      </div>
    </div>
  );
}
