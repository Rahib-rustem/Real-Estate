'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getAllAgencies, TopAgency } from '@/shared/libs/api';
import { useI18n } from '@/shared/contexts/I18nContext';

export default function AgenciesPage() {
  const { t } = useI18n();
  const [agencies, setAgencies] = useState<TopAgency[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAgencies() {
      try {
        setLoading(true);
        const data = await getAllAgencies(); // Load all active agencies
        setAgencies(data);
      } catch (error) {
        console.error('Failed to load agencies:', error);
      } finally {
        setLoading(false);
      }
    }

    loadAgencies();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-6"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-64 bg-white rounded-lg animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">{t('agencies.title')}</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {agencies.map((agency) => (
            <Link
              key={agency.id}
              href={`/agencies/${agency.id}`}
              className="bg-white border border-gray-200 rounded-xl hover:shadow-lg transition-shadow p-6"
            >
              {/* Agency Logo */}
              <div className="flex items-center justify-center mb-4">
                {agency.logoUrl ? (
                  <Image
                    src={agency.logoUrl}
                    alt={agency.name}
                    width={80}
                    height={80}
                    className="h-20 w-20 object-contain rounded-lg"
                  />
                ) : (
                  <div className="h-20 w-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                    <svg
                      className="w-10 h-10 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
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

              {/* Agency Name */}
              <h3 className="text-lg font-bold text-gray-900 mb-2 text-center line-clamp-2">
                {agency.name}
              </h3>

              {/* Listing Count */}
              <div className="flex items-center justify-center gap-1 text-sm text-gray-600 mb-3">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  />
                </svg>
                <span>{t('agencies.listingsCount').replace('{{count}}', String(agency.listingCount))}</span>
              </div>

              {/* Description (if available) */}
              {agency.description && (
                <p className="text-sm text-gray-600 text-center line-clamp-3 mb-4">
                  {agency.description}
                </p>
              )}

              {/* View Button */}
              <div className="mt-4">
                <div className="w-full py-2 px-4 bg-blue-50 text-blue-600 rounded-lg text-center text-sm font-semibold hover:bg-blue-100 transition-colors">
                  {t('agencies.viewAgency')}
                </div>
              </div>
            </Link>
          ))}
        </div>

        {agencies.length === 0 && !loading && (
          <div className="text-center py-12">
            <p className="text-gray-500">{t('agencies.noAgenciesFound')}</p>
          </div>
        )}
      </div>
    </div>
  );
}