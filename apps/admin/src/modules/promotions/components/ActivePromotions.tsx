import { useState, useEffect, useMemo } from 'react';
import { getAllPromotions, deactivatePromotion, PromotionWithListing } from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Button, Badge, Card, DataTable, ConfirmModal, Select, type Column, XIcon, ViewIcon } from '../../../shared/components';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';

export function ActivePromotions() {
  const { t } = useI18n();
  const [promotions, setPromotions] = useState<PromotionWithListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    status: '',
    type: '',
  });

  useEffect(() => {
    fetchPromotions();
  }, [page, filters, pageSize]);
  useEffect(() => {
    setPage(1);
  }, [filters.status, filters.type]);

  const fetchPromotions = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllPromotions({
        page,
        limit: pageSize,
        ...filters,
      });
      setPromotions(response.data);
      setTotal(response.total);
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('az-AZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadgeVariant = (status: string): 'success' | 'error' | 'gray' => {
    if (status === 'ACTIVE') return 'success';
    if (status === 'CANCELLED') return 'error';
    return 'gray';
  };

  const getTypeBadgeVariant = (type: string): 'warning' | 'primary' | 'info' => {
    if (type === 'HIGHLIGHT') return 'warning';
    if (type === 'FEATURED') return 'primary';
    return 'info';
  };

  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivatingPromotionId, setDeactivatingPromotionId] = useState<string | null>(null);

  const handleDeactivate = async (promotionId: string) => {
    setDeactivatingPromotionId(promotionId);
    setShowDeactivateModal(true);
  };

  const confirmDeactivate = async () => {
    if (!deactivatingPromotionId) return;
    try {
      await deactivatePromotion(deactivatingPromotionId);
      setShowDeactivateModal(false);
      setDeactivatingPromotionId(null);
      fetchPromotions();
    } catch (error) {
      console.error('Error deactivating promotion:', error);
      alert(t('admin.failedToDeactivatePromotion'));
    }
  };

  const columns: Column<PromotionWithListing>[] = useMemo(() => [
    {
      key: 'listing',
      label: t('admin.listing'),
      render: (_, promotion) => (
        <div>
          <div className="font-medium text-sm text-gray-900">{promotion.listing?.title || t('admin.nA')}</div>
          <div className="text-xs text-gray-500">{promotion.listing?.price} AZN</div>
        </div>
      ),
    },
    {
      key: 'user',
      label: t('admin.user'),
      render: (_, promotion) => (
        <div>
          <div className="text-sm text-gray-900">{promotion.listing?.owner?.profileData?.firstName || t('admin.nA')}</div>
          <div className="text-xs text-gray-500">{promotion.listing?.owner?.mobileNumber}</div>
        </div>
      ),
    },
    {
      key: 'type',
      label: t('admin.type'),
      render: (_, promotion) => {
        const typeLabels: Record<string, string> = {
          HIGHLIGHT: t('admin.highlight'),
          FEATURED: t('admin.featured'),
          TOP_PLACEMENT: t('admin.topPlacement'),
        };
        return (
          <Badge variant={getTypeBadgeVariant(promotion.type)}>
            {typeLabels[promotion.type] || promotion.type}
          </Badge>
        );
      },
    },
    {
      key: 'dates',
      label: t('admin.dates'),
      render: (_, promotion) => (
        <div className="text-sm">
          <div className="text-gray-900">{formatDate(promotion.startAt)}</div>
          <div className="text-xs text-gray-500">{t('common.to')} {formatDate(promotion.endAt)}</div>
        </div>
      ),
    },
    {
      key: 'price',
      label: t('admin.price'),
      render: (_, promotion) => (
        <div className="text-sm font-medium text-gray-900">{promotion.meta?.budget || 0} AZN</div>
      ),
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, promotion) => (
        <Badge variant={getStatusBadgeVariant(promotion.status)}>
          {promotion.status}
        </Badge>
      ),
    },
    {
      key: 'stats',
      label: t('admin.stats'),
      render: (_, promotion) => (
        <div className="text-sm text-gray-500">
          <div>👁️ {promotion.meta?.impressions || 0} {t('admin.impressions')}</div>
          <div>👆 {promotion.meta?.clicks || 0} {t('admin.clicks')}</div>
        </div>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, promotion) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            icon={<ViewIcon className="w-4 h-4" />}
            onClick={() => window.open(`/listings/${promotion.listingId}`, '_blank')}
          >
            {t('common.view')}
          </Button>
          {promotion.status === 'ACTIVE' && (
            <Button
              variant="ghost"
              size="sm"
              icon={<XIcon className="w-4 h-4" />}
              onClick={() => handleDeactivate(promotion.id)}
            >
              {t('admin.deactivate')}
            </Button>
          )}
        </div>
      ),
    },
  ], [t, formatDate, getTypeBadgeVariant, getStatusBadgeVariant, handleDeactivate]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card padding="md">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label={t('admin.status')}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            options={[
              { value: '', label: t('admin.allStatuses') },
              { value: 'ACTIVE', label: t('admin.active') },
              { value: 'EXPIRED', label: t('admin.expired') },
              { value: 'CANCELLED', label: t('admin.cancelled') },
            ]}
          />
          <Select
            label={t('admin.type')}
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            options={[
              { value: '', label: t('admin.allTypes') },
              { value: 'HIGHLIGHT', label: t('admin.highlight') },
              { value: 'FEATURED', label: t('admin.featured') },
              { value: 'TOP_PLACEMENT', label: t('admin.topPlacement') },
            ]}
          />
        </div>
      </Card>

      {/* Promotions Table */}
      <DataTable
        columns={columns}
        data={promotions}
        loading={loading}
        error={error}
        onRetry={fetchPromotions}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-promotions"
        showLastUpdated={true}
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: setPage,
          onPageSizeChange: (nextLimit) => {
            setPageSize(nextLimit);
            setPage(1);
          },
        }}
        emptyTitle={t('admin.noPromotionsFound')}
        emptyDescription={t('admin.noPromotionsFoundDescription')}
      />

      {/* Deactivate Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeactivateModal}
        onClose={() => {
          setShowDeactivateModal(false);
          setDeactivatingPromotionId(null);
        }}
        onConfirm={confirmDeactivate}
        type="warning"
        title={t('admin.deactivatePromotion')}
        message={t('admin.confirmDeactivatePromotion')}
        confirmText={t('admin.deactivate')}
        cancelText={t('common.cancel')}
      />
    </div>
  );
}
