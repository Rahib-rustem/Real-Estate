'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getTopAgencies, TopAgency } from '@/shared/libs/api';
import { Carousel } from '@/shared/components/carousel';
import { OptimizedImage } from '@/shared/components/OptimizedImage';
import { useI18n } from '@/shared/contexts/I18nContext';

function AgencyCard({ agency }: { agency: TopAgency }) {
  const { t } = useI18n();
  return (
    <Link
      href={`/agencies/${agency.id}`}
      className="flex-shrink-0 w-[280px] sm:w-[300px] bg-white border border-gray-200 rounded-xl hover:shadow-lg transition-shadow p-6"
    >
      {/* Agency Logo */}
      <div className="relative flex items-center justify-center mb-4 h-20 w-20 mx-auto">
        {agency.logoUrl ? (
          <OptimizedImage
            src={agency.logoUrl}
            alt={agency.name}
            width={80}
            height={80}
            className="object-contain rounded-lg"
            unoptimized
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

      {/* Agency Stats */}
      <div className="flex items-center justify-center gap-4 text-sm text-gray-600">
        <div className="flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
          <span>{agency.listingCount} {t('agencies.listingsLabel')}</span>
        </div>
        <div className="flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
            />
          </svg>
          <span>{agency.memberCount} {t('agencies.agentLabel')}</span>
        </div>
      </div>

      {/* Agency Address (if available) */}
      {agency.address && (
        <p className="text-xs text-gray-500 mt-3 text-center line-clamp-2">
          {agency.address}
        </p>
      )}

      {/* View Button */}
      <div className="mt-4">
        <div className="w-full py-2 px-4 bg-blue-50 text-blue-600 rounded-lg text-center text-sm font-semibold hover:bg-blue-100 transition-colors">
          {t('agencies.viewAgency')}
        </div>
      </div>
    </Link>
  );
}

export function TopAgencies() {
  const { t } = useI18n();
  const [agencies, setAgencies] = useState<TopAgency[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTopAgencies() {
      try {
        setLoading(true);
        const data = await getTopAgencies(12);
        setAgencies(data);
      } catch (error) {
        console.error('Failed to load top agencies:', error);
      } finally {
        setLoading(false);
      }
    }

    loadTopAgencies();
  }, []);

  if (loading) {
    return (
      <section className="py-8 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse"></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 bg-white rounded-lg animate-pulse"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (agencies.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-50">
      <Carousel
        title={t('agencies.title')}
        viewMoreLink="/agencies"
        viewMoreText={t('agencies.viewAllAgencies')}
      >
        {agencies.map((agency) => (
          <AgencyCard key={agency.id} agency={agency} />
        ))}
      </Carousel>
    </div>
  );
}
