import { useState, useEffect } from 'react';
import { getAllPromotions, PromotionWithListing } from '../../../lib/api';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Button, Card, EmptyState, Skeleton, ViewIcon } from '../../../shared/components';

export function FeaturedManagement() {
  const { t } = useI18n();
  const [featuredListings, setFeaturedListings] = useState<PromotionWithListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedListings();
  }, []);

  const fetchFeaturedListings = async () => {
    try {
      setLoading(true);
      const response = await getAllPromotions({
        type: 'FEATURED',
        status: 'ACTIVE',
        limit: 50,
      });
      setFeaturedListings(response.data);
    } catch (error) {
      console.error('Error fetching featured listings:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton variant="rectangular" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} variant="rectangular" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {t('admin.currentlyFeaturedListings')} ({featuredListings.length})
        </h3>

        {featuredListings.length === 0 ? (
          <EmptyState
            title={t('admin.noFeaturedListingsAtMoment')}
            description={t('admin.noFeaturedListingsDescription')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredListings.map((promotion) => (
              <Card key={promotion.id} padding="md" className="hover:shadow-md transition-shadow">
                <div className="font-medium text-gray-900 mb-2">
                  {promotion.listing?.title || t('admin.nA')}
                </div>
                <div className="text-sm text-gray-600 mb-2">
                  {promotion.listing?.price} AZN
                </div>
                <div className="text-xs text-gray-500 mb-3">
                  {t('admin.owner')}: {promotion.listing?.owner?.profileData?.firstName || t('admin.nA')}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="text-gray-500">
                    👁️ {promotion.meta?.impressions || 0} {t('admin.impressions')} · 👆 {promotion.meta?.clicks || 0} {t('admin.clicks')}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<ViewIcon className="w-4 h-4" />}
                    onClick={() => window.open(`/listings/${promotion.listingId}`, '_blank')}
                  >
                    {t('common.view')}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>

      <Card padding="md" className="bg-indigo-50 border-indigo-200">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg
              className="h-5 w-5 text-indigo-400"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-indigo-800">{t('admin.featuredListingsInfo')}</h3>
            <div className="mt-2 text-sm text-indigo-700">
              <p>
                {t('admin.featuredListingsDescription')}
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
