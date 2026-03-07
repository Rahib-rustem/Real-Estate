import { useState, useEffect } from 'react';
import { getTransactionAnalytics, type TransactionAnalytics } from '../../../lib/api';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Card, Input, EmptyState, Skeleton } from '../../../shared/components';
import { StatCard } from '../../promotions/components/StatCard';

export function TransactionsAnalytics() {
  const { t } = useI18n();
  const [analytics, setAnalytics] = useState<TransactionAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await getTransactionAnalytics(dateRange.startDate, dateRange.endDate);
      setAnalytics(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton variant="rectangular" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rectangular" />
          ))}
        </div>
        <Skeleton variant="rectangular" />
        <Skeleton variant="rectangular" />
      </div>
    );
  }

  if (!analytics) {
    return (
      <EmptyState
        title={t('admin.noAnalyticsData')}
        description={t('admin.noAnalyticsDataDescription')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card padding="md">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label={t('admin.startDate')}
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
          />
          <Input
            label={t('admin.endDate')}
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title={t('admin.totalRevenue')}
          value={`${(analytics.totalRevenue ?? 0).toFixed(2)} AZN`}
          icon="💰"
          color="blue"
        />
        <StatCard
          title={t('admin.netRevenue')}
          value={`${(analytics.netRevenue ?? 0).toFixed(2)} AZN`}
          icon="📊"
          color="green"
        />
        <StatCard
          title={t('admin.totalTransactions')}
          value={(analytics.totalTransactions ?? 0).toString()}
          icon="📝"
          color="purple"
        />
        <StatCard
          title={t('admin.avgTransaction')}
          value={`${(analytics.averageTransactionValue ?? 0).toFixed(2)} AZN`}
          icon="💳"
          color="yellow"
        />
      </div>

      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.transactionStatusBreakdown')}</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(analytics.statusBreakdown).map(([status, count]) => (
            <div key={status} className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">{count}</div>
              <div className="text-xs text-gray-500 uppercase mt-1">{status}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.successRate')}</h3>
        <div className="text-center">
          <div className="text-5xl font-bold text-green-600">{analytics.successRate}</div>
          <div className="text-sm text-gray-500 mt-2">{t('admin.ofTransactionsCompleted')}</div>
        </div>
      </Card>
    </div>
  );
}
