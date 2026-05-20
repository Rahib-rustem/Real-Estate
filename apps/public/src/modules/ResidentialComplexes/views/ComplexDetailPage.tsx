'use client';

import type { ListingResponse } from '@/lib/apartments-shared';
import type { ResidentialComplex } from '@/shared/libs/api';
import { ComplexDetailAboutColumn } from '../components/detail/ComplexDetailAboutColumn';
import { ComplexDetailContactSidebar } from '../components/detail/ComplexDetailContactSidebar';
import { ComplexDetailGallery } from '../components/detail/ComplexDetailGallery';
import { ComplexDetailHeader } from '../components/detail/ComplexDetailHeader';
import { ComplexDetailListingsSection } from '../components/detail/ComplexDetailListingsSection';
import { ComplexDetailLoadingSkeleton } from '../components/detail/ComplexDetailLoadingSkeleton';
import { ComplexDetailNotFound } from '../components/detail/ComplexDetailNotFound';
import { ComplexDetailPlansSection } from '../components/detail/ComplexDetailPlansSection';
import { ComplexPlanDetailModal } from '../components/detail/ComplexPlanDetailModal';
import { ComplexPlansSummary } from '../components/detail/ComplexPlansSummary';
import { ComplexPreviewBanner } from '../components/detail/ComplexPreviewBanner';
import { useComplexDetail } from '../hooks/useComplexDetail';

export interface ComplexDetailPageProps {
  initialComplex?: ResidentialComplex | null;
  initialListings?: ListingResponse[];
}

export function ComplexDetailPage({
  initialComplex,
  initialListings = [],
}: ComplexDetailPageProps) {
  const detail = useComplexDetail({ initialComplex, initialListings });

  if (detail.loading) {
    return <ComplexDetailLoadingSkeleton />;
  }

  if (!detail.complex) {
    return <ComplexDetailNotFound />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {detail.isPreviewMode && (
        <ComplexPreviewBanner message={detail.t('complexDetail.previewMode')} />
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ComplexDetailHeader
          complex={detail.complex}
          complexesLabel={detail.t('complexDetail.complexes')}
          viewCountFormatted={detail.formatPrice(detail.complex.viewCount || 0)}
        />
        <ComplexDetailGallery detail={detail} />
        <ComplexPlansSummary detail={detail} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <ComplexDetailAboutColumn detail={detail} />
          <ComplexDetailContactSidebar detail={detail} />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <ComplexDetailPlansSection detail={detail} />
        <ComplexDetailListingsSection detail={detail} />
      </div>

      <ComplexPlanDetailModal detail={detail} />
    </div>
  );
}
