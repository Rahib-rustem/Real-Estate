import { useState, useEffect, useMemo } from 'react';
import {
  getPaymentIntents,
  getPaymentWebhookEvents,
  type PaymentIntentRecord,
  type PaymentWebhookEvent,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Button, Badge, Card, DataTable, Select, Input, Modal, type Column } from '../../../shared/components';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';
import { formatAzDateOnly, normalizeAmount } from './utils';

export function PaymentIntentsTab() {
  const { t } = useI18n();
  const [items, setItems] = useState<PaymentIntentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIntent, setSelectedIntent] = useState<PaymentIntentRecord | null>(null);
  const [intentWebhooks, setIntentWebhooks] = useState<PaymentWebhookEvent[]>([]);
  const [intentWebhookLoading, setIntentWebhookLoading] = useState(false);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    userId: '',
    provider: '',
    status: '',
    purpose: '',
    paymentIntentId: '',
  });

  useEffect(() => {
    fetchData();
  }, [page, pageSize, filters.userId, filters.provider, filters.status, filters.purpose, filters.paymentIntentId]);

  useEffect(() => {
    if (!selectedIntent?.paymentIntentId) {
      setIntentWebhooks([]);
      return;
    }
    const loadWebhooks = async () => {
      setIntentWebhookLoading(true);
      try {
        const res = await getPaymentWebhookEvents({
          paymentIntentId: selectedIntent.paymentIntentId || undefined,
          limit: 5,
          page: 1,
        });
        setIntentWebhooks(res.data);
      } finally {
        setIntentWebhookLoading(false);
      }
    };
    loadWebhooks();
  }, [selectedIntent?.paymentIntentId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getPaymentIntents({
        page,
        limit: pageSize,
        userId: filters.userId || undefined,
        provider: filters.provider || undefined,
        status: filters.status || undefined,
        purpose: (filters.purpose || undefined) as any,
        paymentIntentId: filters.paymentIntentId || undefined,
      });
      setItems(response.data);
      setTotal(response.total);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<PaymentIntentRecord>[] = useMemo(() => [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, item) => <div className="text-sm text-gray-900">{formatAzDateOnly(item.createdAt)}</div>,
      sortable: true,
    },
    {
      key: 'paymentIntentId',
      label: 'Intent ID',
      render: (_, item) => (
        <div className="text-sm font-mono text-gray-600">{item.paymentIntentId || '-'}</div>
      ),
    },
    {
      key: 'userId',
      label: t('admin.user'),
      render: (_, item) => <div className="text-sm text-gray-900">{item.userId}</div>,
    },
    {
      key: 'purpose',
      label: t('admin.type'),
      render: (_, item) => <div className="text-sm text-gray-700">{item.purpose}</div>,
    },
    {
      key: 'provider',
      label: t('admin.paymentMethod'),
      render: (_, item) => <div className="text-sm text-gray-700">{item.provider || '-'}</div>,
    },
    {
      key: 'amount',
      label: t('admin.amount'),
      render: (_, item) => (
        <div className="text-sm font-medium text-gray-900">
          {normalizeAmount(item.amount).toFixed(2)} {item.currency}
        </div>
      ),
      sortable: true,
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, item) => (
        <Badge
          variant={
            item.status === 'completed' ? 'success' :
            item.status === 'pending' ? 'warning' :
            item.status === 'failed' ? 'error' : 'gray'
          }
        >
          {item.status}
        </Badge>
      ),
    },
    {
      key: 'source',
      label: 'Mənbə',
      render: (_, item) => <div className="text-sm text-gray-600">{item.source}</div>,
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, item) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedIntent(item)}>
          Bax
        </Button>
      ),
    },
  ], [t]);

  return (
    <div className="space-y-4">
      <Card padding="md">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Input
            label="İstifadəçi ID"
            value={filters.userId}
            onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
            placeholder="UUID"
          />
          <Input
            label="Intent ID"
            value={filters.paymentIntentId}
            onChange={(e) => setFilters({ ...filters, paymentIntentId: e.target.value })}
            placeholder="pi_..."
          />
          <Select
            label="Məqsəd"
            value={filters.purpose}
            onChange={(e) => setFilters({ ...filters, purpose: e.target.value })}
            options={[
              { value: '', label: 'Hamısı' },
              { value: 'promotion_purchase', label: 'Promosiya' },
              { value: 'personal_account_topup', label: 'Şəxsi hesab' },
            ]}
          />
          <Select
            label={t('admin.status')}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            options={[
              { value: '', label: 'Hamısı' },
              { value: 'pending', label: 'Pending' },
              { value: 'completed', label: 'Completed' },
              { value: 'failed', label: 'Failed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
          <Select
            label="Provider"
            value={filters.provider}
            onChange={(e) => setFilters({ ...filters, provider: e.target.value })}
            options={[
              { value: '', label: 'Hamısı' },
              { value: 'stripe', label: 'Stripe' },
              { value: 'bank_card', label: 'Bank kartı' },
              { value: 'portmanat', label: 'Portmanat' },
              { value: 'terminal', label: 'Terminal' },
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
          emptyDescription={t('admin.noPaymentIntents')}
          pagination={{
            page,
            total,
            pageSize,
            onPageChange: setPage,
            onPageSizeChange: setPageSize,
          }}
        />
      </Card>

      {selectedIntent && (
        <Modal isOpen={!!selectedIntent} onClose={() => setSelectedIntent(null)} size="md" title="Ödəniş intenti">
          <div className="p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Ödəniş intenti</h3>
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div><span className="text-gray-500">Intent ID:</span> <span className="font-mono">{selectedIntent.paymentIntentId || '-'}</span></div>
              <div><span className="text-gray-500">İstifadəçi:</span> {selectedIntent.userId}</div>
              <div><span className="text-gray-500">Məqsəd:</span> {selectedIntent.purpose}</div>
              <div><span className="text-gray-500">Məbləğ:</span> {normalizeAmount(selectedIntent.amount).toFixed(2)} {selectedIntent.currency}</div>
              <div><span className="text-gray-500">Status:</span> {selectedIntent.status}</div>
              <div><span className="text-gray-500">Provider:</span> {selectedIntent.provider || '-'}</div>
              <div><span className="text-gray-500">Əlaqəli ID:</span> {selectedIntent.relatedId || '-'}</div>
              <div><span className="text-gray-500">Mənbə:</span> {selectedIntent.source}</div>
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-gray-700">Webhook hadisələri</h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    if (!selectedIntent.paymentIntentId) return;
                    setIntentWebhookLoading(true);
                    try {
                      const res = await getPaymentWebhookEvents({
                        paymentIntentId: selectedIntent.paymentIntentId,
                        limit: 5,
                        page: 1,
                      });
                      setIntentWebhooks(res.data);
                    } finally {
                      setIntentWebhookLoading(false);
                    }
                  }}
                >
                  Yenilə
                </Button>
              </div>
              {intentWebhookLoading && <div className="text-sm text-gray-500">Yüklənir...</div>}
              {!intentWebhookLoading && intentWebhooks.length === 0 && (
                <div className="text-sm text-gray-500">Webhook tapılmadı.</div>
              )}
              {!intentWebhookLoading && intentWebhooks.length > 0 && (
                <div className="space-y-2">
                  {intentWebhooks.map((wh) => (
                    <div key={wh.id} className="rounded border border-gray-200 p-2 text-xs">
                      <div className="flex justify-between">
                        <span className="font-mono">{wh.eventId}</span>
                        <span className="text-gray-600">{wh.status}</span>
                      </div>
                      <div className="text-gray-500">{wh.eventType}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
