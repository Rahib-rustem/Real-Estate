'use client';

import { useI18n } from '@/shared/contexts/I18nContext';

export function ComplexDetailNotFound() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">{t('complexDetail.notFound')}</h1>
        </div>
      </div>
    </div>
  );
}
