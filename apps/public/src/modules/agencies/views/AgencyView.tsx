'use client';

import { useRouter } from 'next/navigation';
import { useAgency } from '../hooks/useAgency';
import { Button } from '@/design-system';
import { AgencyPageClient } from '../components/AgencyPageClient';
import { AgencySkeleton } from '../components/AgencySkeleton';
import { useI18n } from '@/shared/contexts/I18nContext';

interface AgencyViewProps {
  initialAgency?: any | null;
  initialListings?: any[];
}

export default function AgencyView({ initialAgency, initialListings = [] }: AgencyViewProps) {
  const router = useRouter();
  const { t } = useI18n();
  const { agency, listings, loading, error, errorMessage, agencyId } = useAgency({
    initialAgency,
    initialListings,
  });

  if (loading) {
    return <AgencySkeleton />;
  }

  if (error || !agency) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('errors.pageNotFound')}</h1>
          <p className="text-gray-600 mb-4">{errorMessage || t('agencies.notFound')}</p>
          {agencyId && (
            <p className="text-sm text-gray-500 mb-4">ID: {agencyId}</p>
          )}
          <Button
            variant="primary"
            onClick={() => router.push('/')}
            className="px-4 py-2"
          >
            {t('favorites.goHome')}
          </Button>
        </div>
      </div>
    );
  }

  return <AgencyPageClient agency={agency} initialListings={listings} />;
}
