import { useState, useEffect, useMemo } from 'react';
import { getPromotionRefunds, PromotionRefund } from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Badge, DataTable, type Column } from '../../../shared/components';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';

export function RefundHistory() {
  const { t } = useI18n();
  const [refunds, setRefunds] = useState<PromotionRefund[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchRefunds();
  }, [page, pageSize]);

  const fetchRefunds = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getPromotionRefunds({
        page,
        limit: pageSize,
      });
      setRefunds(response.data);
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

  const getStatusBadgeVariant = (status: string): 'success' | 'warning' | 'error' => {
    if (status === 'completed') return 'success';
    if (status === 'pending') return 'warning';
    return 'error';
  };

  const getStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
      completed: 'Tamamlandı',
      pending: 'Gözləyir',
      failed: 'Uğursuz',
    };
    return labels[status] || status;
  };

  const columns: Column<PromotionRefund>[] = useMemo(() => [
    {
      key: 'id',
      label: 'ID',
      render: (_, refund) => (
        <span className="text-xs font-mono text-gray-500">{refund.id.slice(0, 8)}...</span>
      ),
    },
    {
      key: 'listing',
      label: 'Elan',
      render: (_, refund) => (
        <div>
          <div className="font-medium text-sm text-gray-900">
            {refund.promotion?.listing?.title || 'N/A'}
          </div>
          <div className="text-xs text-gray-500">
            {refund.promotion?.type}
          </div>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Məbləğ',
      render: (_, refund) => (
        <span className="font-medium text-green-600">{refund.amount} AZN</span>
      ),
    },
    {
      key: 'reason',
      label: 'Səbəb',
      render: (_, refund) => (
        <span className="text-sm text-gray-700 max-w-xs truncate block" title={refund.reason}>
          {refund.reason}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (_, refund) => (
        <Badge variant={getStatusBadgeVariant(refund.status)}>
          {getStatusLabel(refund.status)}
        </Badge>
      ),
    },
    {
      key: 'admin',
      label: 'Admin',
      render: (_, refund) => (
        <span className="text-sm text-gray-600">{refund.admin?.name || 'N/A'}</span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Tarix',
      render: (_, refund) => (
        <div className="text-sm">
          <div className="text-gray-900">{formatDate(refund.createdAt)}</div>
          {refund.completedAt && (
            <div className="text-xs text-gray-500">
              Tamamlandı: {formatDate(refund.completedAt)}
            </div>
          )}
        </div>
      ),
    },
  ], []);

  return (
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={refunds}
        loading={loading}
        error={error}
        onRetry={fetchRefunds}
        searchable={false}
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
        emptyTitle="Geri qaytarma tapılmadı"
        emptyDescription="Hələ heç bir promosiya geri qaytarması həyata keçirilməyib"
      />
    </div>
  );
}
