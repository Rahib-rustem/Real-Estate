import { useState, useEffect, useMemo } from 'react';
import { getPaymentWebhookEvents, replayPaymentWebhookEvent, type PaymentWebhookEvent } from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Button, Badge, Card, DataTable, Select, Input, type Column } from '../../../shared/components';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';
import { formatAzDateTime } from './utils';

export function WebhookLogsTab() {
  const { t } = useI18n();
  const [items, setItems] = useState<PaymentWebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    provider: '',
    status: '',
    eventType: '',
    eventId: '',
  });

  useEffect(() => {
    fetchData();
  }, [page, pageSize, filters.provider, filters.status, filters.eventType, filters.eventId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getPaymentWebhookEvents({
        page,
        limit: pageSize,
        provider: filters.provider || undefined,
        status: filters.status || undefined,
        eventType: filters.eventType || undefined,
        eventId: filters.eventId || undefined,
      });
      setItems(response.data);
      setTotal(response.total);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<PaymentWebhookEvent>[] = useMemo(() => [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, item) => <div className="text-sm text-gray-900">{formatAzDateTime(item.createdAt)}</div>,
      sortable: true,
    },
    {
      key: 'eventId',
      label: 'Event ID',
      render: (_, item) => <div className="text-sm font-mono text-gray-600">{item.eventId}</div>,
    },
    {
      key: 'eventType',
      label: 'Event type',
      render: (_, item) => <div className="text-sm text-gray-700">{item.eventType}</div>,
    },
    {
      key: 'provider',
      label: 'Provider',
      render: (_, item) => <div className="text-sm text-gray-700">{item.provider}</div>,
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, item) => (
        <Badge
          variant={
            item.status === 'processed' ? 'success' :
            item.status === 'received' ? 'warning' :
            'error'
          }
        >
          {item.status}
        </Badge>
      ),
    },
    {
      key: 'error',
      label: t('common.description'),
      render: (_, item) => <div className="text-sm text-gray-600 truncate max-w-xs">{item.error || '-'}</div>,
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, item) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            await replayPaymentWebhookEvent(item.id);
            fetchData();
          }}
        >
          Replay
        </Button>
      ),
    },
  ], [t]);

  return (
    <div className="space-y-4">
      <Card padding="md">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            label="Event ID"
            value={filters.eventId}
            onChange={(e) => setFilters({ ...filters, eventId: e.target.value })}
            placeholder="evt_..."
          />
          <Input
            label="Event type"
            value={filters.eventType}
            onChange={(e) => setFilters({ ...filters, eventType: e.target.value })}
            placeholder="payment_intent.succeeded"
          />
          <Select
            label={t('admin.status')}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            options={[
              { value: '', label: 'Hamısı' },
              { value: 'received', label: 'Received' },
              { value: 'processed', label: 'Processed' },
              { value: 'failed', label: 'Failed' },
            ]}
          />
          <Select
            label="Provider"
            value={filters.provider}
            onChange={(e) => setFilters({ ...filters, provider: e.target.value })}
            options={[
              { value: '', label: 'Hamısı' },
              { value: 'stripe', label: 'Stripe' },
            ]}
          />
        </div>
      </Card>

      <Card padding="none">
        <DataTable
          columns={columns}
          data={items}
          loading={loading}
          error={error || undefined}
          onRetry={fetchData}
          emptyTitle={t('admin.noDataFound')}
          emptyDescription={t('admin.noWebhookLogs')}
          pagination={{
            page,
            total,
            pageSize,
            onPageChange: setPage,
            onPageSizeChange: setPageSize,
          }}
        />
      </Card>
    </div>
  );
}
