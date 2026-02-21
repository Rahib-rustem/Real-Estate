'use client';

import { useRouter } from 'next/navigation';
import { useAgency } from '../hooks/useAgency';
import { AgencyPageClient } from '../components/AgencyPageClient';
import { AgencySkeleton } from '../components/AgencySkeleton';

interface AgencyViewProps {
  initialAgency?: any | null;
  initialListings?: any[];
}

export default function AgencyView({ initialAgency, initialListings = [] }: AgencyViewProps) {
  const router = useRouter();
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
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Səhifə tapılmadı</h1>
          <p className="text-gray-600 mb-4">{errorMessage || 'Agentlik tapılmadı'}</p>
          {agencyId && (
            <p className="text-sm text-gray-500 mb-4">ID: {agencyId}</p>
          )}
          <button
            onClick={() => router.push('/')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Ana səhifəyə qayıt
          </button>
        </div>
      </div>
    );
  }

  return <AgencyPageClient agency={agency} initialListings={listings} />;
}
