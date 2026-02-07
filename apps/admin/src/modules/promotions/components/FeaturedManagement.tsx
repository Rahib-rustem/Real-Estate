import { useState, useEffect, useMemo } from 'react';
import { getAllPromotions, deactivatePromotion, PromotionWithListing } from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import { Button, Card, EmptyState, Skeleton, Badge, Select, ConfirmModal, ViewIcon, XIcon, RefreshIcon } from '../../../shared/components';

export function FeaturedManagement() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [featuredListings, setFeaturedListings] = useState<PromotionWithListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'impressions' | 'clicks' | 'date'>('impressions');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  useEffect(() => {
    fetchFeaturedListings();
  }, []);

  const fetchFeaturedListings = async () => {
    try {
      setLoading(true);
      const response = await getAllPromotions({
        type: 'featured',
        status: 'active',
        limit: 100,
      });
      setFeaturedListings(response.data);
    } catch (error) {
      const message = getApiErrorMessage(error, 'Seçilmiş elanları yükləmək alınmadı');
      if (message) {
        console.error('Error fetching featured listings:', error);
        showToast(message, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics
  const stats = useMemo(() => {
    const totalImpressions = featuredListings.reduce((sum, p) => sum + (p.meta?.impressions || 0), 0);
    const totalClicks = featuredListings.reduce((sum, p) => sum + (p.meta?.clicks || 0), 0);
    const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : '0.00';
    const totalBudget = featuredListings.reduce((sum, p) => sum + (p.meta?.budget || 0), 0);

    return {
      total: featuredListings.length,
      totalImpressions,
      totalClicks,
      ctr,
      totalBudget,
    };
  }, [featuredListings]);

  // Sort listings
  const sortedListings = useMemo(() => {
    return [...featuredListings].sort((a, b) => {
      let aVal: number, bVal: number;

      switch (sortBy) {
        case 'impressions':
          aVal = a.meta?.impressions || 0;
          bVal = b.meta?.impressions || 0;
          break;
        case 'clicks':
          aVal = a.meta?.clicks || 0;
          bVal = b.meta?.clicks || 0;
          break;
        case 'date':
          aVal = new Date(a.startAt).getTime();
          bVal = new Date(b.startAt).getTime();
          break;
        default:
          return 0;
      }

      return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
    });
  }, [featuredListings, sortBy, sortOrder]);

  const handleDeactivate = (promotionId: string) => {
    setDeactivatingId(promotionId);
    setShowDeactivateModal(true);
  };

  const confirmDeactivate = async () => {
    if (!deactivatingId) return;

    try {
      await deactivatePromotion(deactivatingId);
      showToast('Seçilmiş promosiya ləğv edildi', 'success');
      setShowDeactivateModal(false);
      setDeactivatingId(null);
      fetchFeaturedListings();
    } catch (error) {
      showToast('Promosiya ləğv edilə bilmədi', 'error');
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('az-AZ', {
      month: 'short',
      day: 'numeric',
    });
  };

  const getDaysRemaining = (endAt: string) => {
    const end = new Date(endAt);
    const now = new Date();
    const days = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return days;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rectangular" height={80} />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} variant="rectangular" height={150} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card padding="md" className="text-center">
          <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
          <div className="text-xs text-gray-500">Aktiv Seçilmiş</div>
        </Card>
        <Card padding="md" className="text-center">
          <div className="text-2xl font-bold text-green-600">{stats.totalImpressions.toLocaleString()}</div>
          <div className="text-xs text-gray-500">Ümumi Görüntülər</div>
        </Card>
        <Card padding="md" className="text-center">
          <div className="text-2xl font-bold text-purple-600">{stats.totalClicks.toLocaleString()}</div>
          <div className="text-xs text-gray-500">Ümumi Kliklər</div>
        </Card>
        <Card padding="md" className="text-center">
          <div className="text-2xl font-bold text-orange-600">{stats.ctr}%</div>
          <div className="text-xs text-gray-500">CTR</div>
        </Card>
        <Card padding="md" className="text-center">
          <div className="text-2xl font-bold text-indigo-600">{stats.totalBudget.toLocaleString()} AZN</div>
          <div className="text-xs text-gray-500">Ümumi Gəlir</div>
        </Card>
      </div>

      {/* Controls */}
      <Card padding="md">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Sırala:</span>
            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              options={[
                { value: 'impressions', label: 'Görüntülərə görə' },
                { value: 'clicks', label: 'Kliklərə görə' },
                { value: 'date', label: 'Tarixə görə' },
              ]}
              className="w-40"
            />
            <Select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              options={[
                { value: 'desc', label: 'Azalan' },
                { value: 'asc', label: 'Artan' },
              ]}
              className="w-28"
            />
          </div>
          <div className="ml-auto">
            <Button
              variant="ghost"
              icon={<RefreshIcon className="w-4 h-4" />}
              onClick={fetchFeaturedListings}
            >
              Yenilə
            </Button>
          </div>
        </div>
      </Card>

      {/* Featured Listings Grid */}
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {t('admin.currentlyFeaturedListings')} ({sortedListings.length})
        </h3>

        {sortedListings.length === 0 ? (
          <EmptyState
            title={t('admin.noFeaturedListingsAtMoment')}
            description={t('admin.noFeaturedListingsDescription')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedListings.map((promotion) => {
              const daysRemaining = getDaysRemaining(promotion.endAt);
              const isExpiringSoon = daysRemaining <= 2;

              return (
                <Card key={promotion.id} padding="md" className="hover:shadow-md transition-shadow border-l-4 border-l-yellow-400">
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-medium text-gray-900 flex-1 truncate">
                      {promotion.listing?.title || t('admin.nA')}
                    </div>
                    <Badge variant={isExpiringSoon ? 'warning' : 'success'} className="ml-2 flex-shrink-0">
                      {daysRemaining > 0 ? `${daysRemaining} gün` : 'Bitir'}
                    </Badge>
                  </div>
                  <div className="text-sm font-semibold text-blue-600 mb-2">
                    {promotion.listing?.price?.toLocaleString()} AZN
                  </div>
                  <div className="text-xs text-gray-500 mb-3">
                    <div>{t('admin.owner')}: {promotion.listing?.owner?.profileData?.firstName || promotion.listing?.owner?.mobileNumber || t('admin.nA')}</div>
                    <div>{formatDate(promotion.startAt)} - {formatDate(promotion.endAt)}</div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2 mb-3 p-2 bg-gray-50 rounded-lg">
                    <div className="text-center">
                      <div className="text-sm font-semibold text-gray-900">{(promotion.meta?.impressions || 0).toLocaleString()}</div>
                      <div className="text-xs text-gray-500">Görüntü</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-semibold text-gray-900">{(promotion.meta?.clicks || 0).toLocaleString()}</div>
                      <div className="text-xs text-gray-500">Klik</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-semibold text-gray-900">
                        {promotion.meta?.impressions && promotion.meta.impressions > 0
                          ? ((promotion.meta.clicks || 0) / promotion.meta.impressions * 100).toFixed(1)
                          : '0.0'}%
                      </div>
                      <div className="text-xs text-gray-500">CTR</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<ViewIcon className="w-4 h-4" />}
                      onClick={() => window.open(`/listings/${promotion.listingId}`, '_blank')}
                    >
                      {t('common.view')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<XIcon className="w-4 h-4" />}
                      onClick={() => handleDeactivate(promotion.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Ləğv et
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </Card>

      {/* Info Card */}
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
              <p>{t('admin.featuredListingsDescription')}</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Seçilmiş elanlar ana səhifədə üst sıralarda göstərilir</li>
                <li>CTR (Click-Through Rate) klik nisbətini göstərir</li>
                <li>Promosiya bitənə 2 gün qalmış xəbərdarlıq göstərilir</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>

      {/* Deactivate Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeactivateModal}
        onClose={() => {
          setShowDeactivateModal(false);
          setDeactivatingId(null);
        }}
        onConfirm={confirmDeactivate}
        type="warning"
        title="Promosiya ləğv edilsin?"
        message="Bu seçilmiş promosiya ləğv ediləcək. İstifadəçiyə geri ödəniş edilməyəcək."
        confirmText="Ləğv et"
        cancelText={t('common.cancel')}
      />
    </div>
  );
}
