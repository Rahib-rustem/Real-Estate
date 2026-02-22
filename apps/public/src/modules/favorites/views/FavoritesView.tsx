'use client';

import Link from 'next/link';
import { useFavorites } from '@/shared/hooks/favorites';
import { useI18n } from '@/shared/contexts/I18nContext';
import { ListingCard } from '@/shared/components/listings';
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  Badge,
} from '@/design-system';
import { Container, Stack, Grid } from '@/design-system/layouts';

export default function FavoritesView() {
  const { t } = useI18n();
  const { favorites } = useFavorites();

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <Container>
        <Stack gap={6}>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                  {t('favorites.emptyListings')}
                </h1>
                {favorites.length > 0 && (
                  <Badge variant="primary" size="lg">
                    {favorites.length}
                  </Badge>
                )}
              </div>
              <p className="text-gray-600 mt-1">{t('favorites.subtitle')}</p>
            </div>
            <Link href="/">
              <Button variant="primary">
                {t('favorites.goHome')}
              </Button>
            </Link>
          </div>

          {/* Content */}
          {favorites.length === 0 ? (
            <Card>
              <CardBody className="py-16">
                <EmptyState
                  title={t('favorites.emptyTitle')}
                  description={t('favorites.emptyDescription')}
                  icon="heart"
                  action={
                    <Link href="/">
                      <Button variant="primary" size="lg">
                        {t('favorites.viewListings')}
                      </Button>
                    </Link>
                  }
                />
              </CardBody>
            </Card>
          ) : (
            <Grid cols={4} gap={4}>
              {favorites.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </Grid>
          )}
        </Stack>
      </Container>
    </div>
  );
}
