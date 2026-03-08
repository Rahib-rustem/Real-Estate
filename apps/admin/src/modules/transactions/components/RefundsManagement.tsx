import { useState, useEffect, useMemo } from 'react';
import { useGetAllRefundsQuery, type Refund } from '@/api/transactionsApi';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Badge, Card, DataTable, Select, type Column } from '@/shared/components';
import { usePagedQuery } from '@/shared/hooks/usePagedQuery';
import { formatDateOnly } from '@/shared/utils/date';

export function RefundsManagement() {
  const { t } = useI18n();
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading: loading, error: queryError, refetch } = useGetAllRefundsQuery({
    page,
    limit: pageSize,
    status: statusFilter || undefined,
  });
  const refunds = data?.data ?? [];
  const total = data?.total ?? 0;
  const error = queryError ? getApiErrorMessage(queryError, t('errors.generic')) : null;

  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  const columns: Column<Refund>[] = useMemo(() => [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, refund) => <div className="text-sm text-gray-900">{formatDateOnly(refund.createdAt)}</div>,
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
          {(refund.initiatedBy as { profileData?: { firstName?: string } })?.profileData?.firstName || t('admin.adminUser')}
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
        onRetry={refetch}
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
