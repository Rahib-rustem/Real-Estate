'use client';

import { useI18n } from '@/shared/contexts/I18nContext';
import { ComplexesGrid } from '../components/list/ComplexesGrid';
import ComplexesListLoading from '../components/list/ComplexesListLoading';
import { ComplexesSearchToolbar } from '../components/list/ComplexesSearchToolbar';
import { useComplexesList } from '../hooks/useComplexesList';

export function ComplexesListPage() {
  const { t } = useI18n();
  const list = useComplexesList();

  if (list.loading) {
    return <ComplexesListLoading />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ComplexesSearchToolbar list={list} title={t('complexes.title')} t={t} />
        <ComplexesGrid
          complexes={list.filteredComplexes}
          formatPrice={list.formatPrice}
          priceNotSetLabel={t('complexes.priceNotSet')}
          emptyMessage={t('complexes.noComplexesFound')}
        />
      </div>
    </div>
  );
}
