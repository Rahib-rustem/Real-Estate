import { useState, useEffect, useMemo } from 'react';
import {
  getAdminPersonalAccountTransactions,
  getAdminPersonalAccountStats,
  type PersonalAccountTransaction,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Badge, Card, DataTable, Select, Input, type Column } from '../../../shared/components';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';
import { StatCard } from '../../promotions/components/StatCard';
import { formatAzDateTime, normalizeAmount } from './utils';

export function PersonalAccountTransactions() {
  const { t } = useI18n();
  const [transactions, setTransactions] = useState<PersonalAccountTransaction[]>([]);
  const [stats, setStats] = useState<{
    totalTopUps: number;
    totalPurchases: number;
    totalRefunds: number;
    pendingTransactions: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { page, setPage, pageSize, setPageSize } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    userId: '',
    type: '',
    status: '',
  });

  useEffect(() => {
    fetchData();
  }, [page, pageSize, filters.userId, filters.type, filters.status]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [transactionsResponse, statsResponse] = await Promise.all([
        getAdminPersonalAccountTransactions({
          page,
          limit: pageSize,
          userId: filters.userId || undefined,
          type: (filters.type || undefined) as any,
          status: (filters.status || undefined) as any,
        }),
        getAdminPersonalAccountStats(),
      ]);
      setTransactions(transactionsResponse.data);
      setTotal(transactionsResponse.total);
      setStats(statsResponse);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const columns: Column<PersonalAccountTransaction>[] = useMemo(() => [
    {
      key: 'createdAt',
      label: t('common.date'),
      render: (_, txn) => (
        <div className="text-sm text-gray-900">{formatAzDateTime(txn.createdAt)}</div>
      ),
      sortable: true,
    },
    {
      key: 'id',
      label: t('admin.transactionId'),
      render: (_, txn) => (
        <div className="text-sm font-mono text-gray-600">{txn.id.substring(0, 8)}...</div>
      ),
    },
    {
      key: 'userId',
      label: t('admin.user'),
      render: (_, txn) => (
        <div className="text-sm text-gray-900">{txn.userId}</div>
      ),
    },
    {
      key: 'type',
      label: t('admin.type'),
      render: (_, txn) => (
        <div className="text-sm text-gray-700">{txn.type}</div>
      ),
    },
    {
      key: 'amount',
      label: t('admin.amount'),
      render: (_, txn) => (
        <div className="text-sm font-medium text-gray-900">
          {normalizeAmount(txn.amount).toFixed(2)} AZN
        </div>
      ),
      sortable: true,
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, txn) => (
        <Badge
          variant={
            txn.status === 'completed' ? 'success' :
            txn.status === 'pending' ? 'warning' :
            txn.status === 'failed' ? 'error' : 'gray'
          }
        >
          {txn.status}
        </Badge>
      ),
    },
    {
      key: 'paymentMethod',
      label: t('admin.paymentMethod'),
      render: (_, txn) => (
        <div className="text-sm text-gray-700">{txn.paymentMethod || '-'}</div>
      ),
    },
    {
      key: 'description',
      label: t('common.description'),
      render: (_, txn) => (
        <div className="text-sm text-gray-600 truncate max-w-xs">
          {txn.description || '-'}
        </div>
      ),
    },
  ], [t]);

  return (
    <div className="space-y-4">
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Ümumi Artırmalar" value={`${(stats.totalTopUps ?? 0).toFixed(2)} AZN`} icon="➕" color="green" />
          <StatCard title="Ümumi Xərclər" value={`${(stats.totalPurchases ?? 0).toFixed(2)} AZN`} icon="💳" color="blue" />
          <StatCard title="Ümumi Geri Qaytarmalar" value={`${(stats.totalRefunds ?? 0).toFixed(2)} AZN`} icon="↩️" color="purple" />
          <StatCard title="Gözləyən" value={(stats.pendingTransactions ?? 0).toString()} icon="⏳" color="yellow" />
        </div>
      )}

      <Card padding="md">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="İstifadəçi ID"
            value={filters.userId}
            onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
            placeholder="UUID"
          />
          <Select
            label={t('admin.type')}
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            options={[
              { value: '', label: 'Hamısı' },
              { value: 'top_up', label: 'top_up' },
              { value: 'purchase', label: 'purchase' },
              { value: 'refund', label: 'refund' },
            ]}
          />
          <Select
            label={t('admin.status')}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            options={[
              { value: '', label: 'Hamısı' },
              { value: 'completed', label: t('admin.completed') },
              { value: 'pending', label: t('admin.pending') },
              { value: 'failed', label: t('admin.failed') },
              { value: 'cancelled', label: t('admin.cancelled') },
            ]}
          />
        </div>
      </Card>

      <DataTable
        columns={columns}
        data={transactions}
        loading={loading}
        error={error}
        onRetry={fetchData}
        enableSavedViews={true}
        viewStorageKey="admin-personal-account-transactions"
        showLastUpdated={true}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noTransactionsFound')}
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
      />
    </div>
  );
}
