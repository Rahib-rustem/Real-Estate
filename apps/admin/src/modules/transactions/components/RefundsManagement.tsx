import { useState, useEffect, useMemo } from 'react';
import { getAllRefunds, type Refund } from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Badge, Card, DataTable, Select, type Column } from '../../../shared/components';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';

function formatDate(date: string) {
  return new Date(date).toLocaleString('az-AZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function RefundsManagement() {
  const { t } = useI18n();
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchRefunds();
  }, [page, statusFilter, pageSize]);
  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  const fetchRefunds = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllRefunds({
        page,
        limit: pageSize,
        status: statusFilter,
      });
      setRefunds(response.data);
      setTotal(response.total);
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<Refund>[] = useMemo(() => [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, refund) => <div className="text-sm text-gray-900">{formatDate(refund.createdAt)}</div>,
      sortable: true,
    },
    {
      key: 'id',
      label: t('admin.refundId'),
      render: (_, refund) => (
        <div className="text-sm font-mono text-gray-600">{refund.id.substring(0, 8)}...</div>
      ),
      sortable: true,
    },
    {
      key: 'transactionId',
      label: t('admin.transactionsTab'),
      render: (_, refund) => (
        <div className="text-sm font-mono text-gray-600">{refund.transactionId.substring(0, 8)}...</div>
      ),
    },
    {
      key: 'amount',
      label: t('admin.amount'),
      render: (_, refund) => (
        <div className="text-sm font-medium text-gray-900">{refund.amount} AZN</div>
      ),
      sortable: true,
    },
    {
      key: 'reason',
      label: t('admin.reason'),
      render: (_, refund) => (
        <div>
          <div className="text-sm text-gray-900">{refund.reason}</div>
          {refund.notes && (
            <div className="text-xs text-gray-500 mt-1">{refund.notes}</div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, refund) => (
        <Badge
          variant={
            refund.status === 'COMPLETED' ? 'success' :
            refund.status === 'PENDING' ? 'warning' :
            refund.status === 'PROCESSING' ? 'info' :
            refund.status === 'FAILED' ? 'error' : 'gray'
          }
        >
          {refund.status}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'initiatedBy',
      label: t('admin.initiatedBy'),
      render: (_, refund) => (
        <div className="text-sm text-gray-900">
          {refund.initiatedBy?.profileData?.firstName || t('admin.adminUser')}
        </div>
      ),
    },
  ], [t]);

  return (
    <div className="space-y-4">
      <Card padding="md">
        <div className="flex gap-4">
          <div className="flex-1">
            <Select
              label={t('admin.status')}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: '', label: t('admin.allStatuses') },
                { value: 'PENDING', label: t('admin.pending') },
                { value: 'PROCESSING', label: t('admin.processing') },
                { value: 'COMPLETED', label: t('admin.completed') },
                { value: 'FAILED', label: t('admin.failed') },
                { value: 'CANCELLED', label: t('admin.cancelled') },
              ]}
            />
          </div>
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={refunds}
        loading={loading}
        error={error}
        onRetry={fetchRefunds}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-refunds"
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
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noRefundsFound')}
      />
    </div>
  );
}
