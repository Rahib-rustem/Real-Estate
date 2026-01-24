import { useState, useEffect } from 'react';
import { getPromotionAnalytics, PromotionAnalytics } from '../../../lib/api';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Card, EmptyState, Skeleton } from '../../../shared/components';
import { StatCard } from './StatCard';

export function PromotionAnalyticsTab() {
  const { t } = useI18n();
  const [analytics, setAnalytics] = useState<PromotionAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await getPromotionAnalytics();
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
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title={t('admin.totalPromotions')}
          value={analytics.totalPromotions.toString()}
          icon="📊"
          color="blue"
        />
        <StatCard
          title={t('admin.activeNow')}
          value={analytics.activePromotions.toString()}
          icon="✅"
          color="green"
        />
        <StatCard
          title={t('admin.totalRevenue')}
          value={`${analytics.totalRevenue.toFixed(2)} AZN`}
          icon="💰"
          color="purple"
        />
        <StatCard
          title={t('admin.renewalRate')}
          value={`${(analytics.renewalRate * 100).toFixed(1)}%`}
          icon="🔄"
          color="yellow"
        />
      </div>

      {/* Revenue by Type */}
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.promotionsByType')}</h3>
        <div className="space-y-4">
          {Object.entries(analytics.byType).map(([type, data]) => (
            <div key={type} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <div className="font-medium text-gray-900">{type.replace('_', ' ')}</div>
                <div className="text-sm text-gray-500">{data.count} {t('admin.promotions')}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-gray-900">{data.revenue.toFixed(2)} AZN</div>
                <div className="text-xs text-gray-500">{t('admin.revenue')}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Revenue Trend Chart Placeholder */}
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.revenueTrend')}</h3>
        <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
          <div className="text-center text-gray-500">
            <div className="text-4xl mb-2">📈</div>
            <div>{t('admin.chartVisualizationComingSoon')}</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
