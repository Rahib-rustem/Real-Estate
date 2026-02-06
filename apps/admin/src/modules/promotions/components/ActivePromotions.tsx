import { useState, useEffect, useMemo } from 'react';
import { getAllPromotions, deactivatePromotion, refundPromotion, PromotionWithListing } from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import { Button, Badge, Card, DataTable, ConfirmModal, Modal, Select, type Column, XIcon, ViewIcon, RefundIcon } from '../../../shared/components';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';

export function ActivePromotions() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [promotions, setPromotions] = useState<PromotionWithListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    status: '',
    type: '',
  });

  // Refund modal state
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundingPromotion, setRefundingPromotion] = useState<PromotionWithListing | null>(null);
  const [refunding, setRefunding] = useState(false);
  const [refundForm, setRefundForm] = useState({
    refundType: 'partial' as 'full' | 'partial',
    reason: '',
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

  const handleOpenRefundModal = (promotion: PromotionWithListing) => {
    setRefundingPromotion(promotion);
    setRefundForm({ refundType: 'partial', reason: '' });
    setShowRefundModal(true);
  };

  const handleRefund = async () => {
    if (!refundingPromotion || !refundForm.reason.trim()) return;

    try {
      setRefunding(true);
      const result = await refundPromotion(
        refundingPromotion.id,
        refundForm.refundType,
        refundForm.reason,
      );
      showToast(`Promosiya uğurla geri qaytarıldı: ${result.refund.amount} AZN`, 'success');
      setShowRefundModal(false);
      setRefundingPromotion(null);
      fetchPromotions();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Geri qaytarma zamanı xəta baş verdi'), 'error');
    } finally {
      setRefunding(false);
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
            <>
              <Button
                variant="ghost"
                size="sm"
                icon={<RefundIcon className="w-4 h-4" />}
                onClick={() => handleOpenRefundModal(promotion)}
              >
                Geri qaytar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<XIcon className="w-4 h-4" />}
                onClick={() => handleDeactivate(promotion.id)}
              >
                {t('admin.deactivate')}
              </Button>
            </>
          )}
        </div>
      ),
    },
  ], [t, formatDate, getTypeBadgeVariant, getStatusBadgeVariant, handleDeactivate, handleOpenRefundModal]);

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

      {/* Refund Modal */}
      <Modal
        isOpen={showRefundModal}
        onClose={() => {
          setShowRefundModal(false);
          setRefundingPromotion(null);
        }}
        title="Promosiya geri qaytarma"
        size="md"
      >
        <div className="space-y-4">
          {refundingPromotion && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-gray-500">Elan:</span>
                <span className="font-medium">{refundingPromotion.listing?.title || 'N/A'}</span>
                <span className="text-gray-500">Promosiya növü:</span>
                <Badge variant={getTypeBadgeVariant(refundingPromotion.type)}>
                  {refundingPromotion.type}
                </Badge>
                <span className="text-gray-500">Başlama tarixi:</span>
                <span>{formatDate(refundingPromotion.startAt)}</span>
                <span className="text-gray-500">Bitmə tarixi:</span>
                <span>{formatDate(refundingPromotion.endAt)}</span>
                <span className="text-gray-500">Ödənilib:</span>
                <span className="font-medium">{refundingPromotion.meta?.budget || 0} AZN</span>
              </div>
            </div>
          )}

          <Select
            label="Geri qaytarma növü"
            value={refundForm.refundType}
            onChange={(e) => setRefundForm({ ...refundForm, refundType: e.target.value as 'full' | 'partial' })}
            options={[
              { value: 'partial', label: 'Qalan günlər üçün (qismən)' },
              { value: 'full', label: 'Tam məbləğ' },
            ]}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Səbəb *
            </label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
              value={refundForm.reason}
              onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
              placeholder="Geri qaytarma səbəbini yazın (minimum 3 simvol)"
            />
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-800">
              <strong>Qeyd:</strong> Geri qaytarma istifadəçinin xidmət balansına köçürüləcək. Promosiya ləğv ediləcək.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              variant="ghost"
              onClick={() => {
                setShowRefundModal(false);
                setRefundingPromotion(null);
              }}
              disabled={refunding}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleRefund}
              isLoading={refunding}
              disabled={!refundForm.reason || refundForm.reason.length < 3}
            >
              Geri qaytar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
