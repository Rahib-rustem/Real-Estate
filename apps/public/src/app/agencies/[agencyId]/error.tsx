'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button, EmptyState, EmptyStateIcons, Container, Stack } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

export default function AgencyError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    console.error('Agency error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <Container size="sm" padding="default">
        <EmptyState
          icon={<div className="w-16 h-16 text-error-400">{EmptyStateIcons.error}</div>}
          title={t('errors.agencyLoadFailed')}
          description={t('errors.agencyLoadFailedDescription')}
          size="lg"
          action={
            <Stack direction="horizontal" gap={3} justify="center" align="center" wrap>
              <Button variant="primary" size="md" onClick={reset}>
                {t('common.retry')}
              </Button>
              <Link
                href="/agencies"
                className="inline-flex items-center justify-center h-10 px-4 text-base font-medium rounded-md gap-2 bg-gray-100 text-gray-900 hover:bg-gray-200 active:bg-gray-300 transition-all"
              >
                {t('errors.backToAgencies')}
              </Link>
            </Stack>
          }
        />
      </Container>
    </div>
  );
}
