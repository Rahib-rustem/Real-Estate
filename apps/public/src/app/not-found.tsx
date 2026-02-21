'use client';

import Link from 'next/link';
import { Container, Stack } from '@/design-system/layouts';
import { EmptyState } from '@/design-system/components/EmptyState';
import { useI18n } from '@/shared/contexts/I18nContext';

export default function NotFound() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <Container size="sm" padding="default">
        <EmptyState
          icon={<span className="text-8xl font-bold text-gray-200">404</span>}
          title={t('errors.pageNotFound')}
          description={t('errors.pageNotFoundDescription')}
          size="lg"
          action={
            <Stack direction="horizontal" gap={3} justify="center" align="center" wrap>
              <Link
                href="/"
                className="inline-flex items-center justify-center h-10 px-4 text-base font-medium rounded-md gap-2 bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 transition-all"
              >
                {t('errors.backToHome')}
              </Link>
              <Link
                href="/listings"
                className="inline-flex items-center justify-center h-10 px-4 text-base font-medium rounded-md gap-2 bg-gray-100 text-gray-900 hover:bg-gray-200 active:bg-gray-300 transition-all"
              >
                {t('errors.viewListings')}
              </Link>
            </Stack>
          }
        />
      </Container>
    </div>
  );
}
