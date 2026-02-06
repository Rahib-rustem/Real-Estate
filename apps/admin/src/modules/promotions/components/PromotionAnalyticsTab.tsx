import { useState, useEffect, useMemo } from 'react';
import { getPromotionAnalytics, getAllPromotions, PromotionAnalytics, PromotionWithListing } from '../../../lib/api';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Card, EmptyState, Skeleton, Badge, Button, RefreshIcon } from '../../../shared/components';
import { StatCard } from './StatCard';

// Simple bar chart component
function BarChart({ data, maxValue }: { data: { label: string; value: number; color: string }[]; maxValue: number }) {
  return (
    <div className="space-y-3">
      {data.map((item, index) => (
        <div key={index} className="flex items-center gap-3">
          <div className="w-24 text-sm text-gray-600 truncate">{item.label}</div>
          <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${maxValue > 0 ? (item.value / maxValue) * 100 : 0}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
          <div className="w-20 text-sm font-semibold text-gray-900 text-right">{item.value.toLocaleString()}</div>
        </div>
      ))}
    </div>
  );
}

// Donut chart component
function DonutChart({ data, size = 160 }: { data: { label: string; value: number; color: string }[]; size?: number }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  let cumulativePercent = 0;

  return (
    <div className="flex items-center gap-6">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="transform -rotate-90">
          {data.map((item, index) => {
            const percent = total > 0 ? (item.value / total) * 100 : 0;
            const startPercent = cumulativePercent;
            cumulativePercent += percent;

            const dashArray = `${percent} ${100 - percent}`;
            const dashOffset = -startPercent;

            return (
              <circle
                key={index}
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke={item.color}
                strokeWidth="20"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{total.toLocaleString()}</div>
            <div className="text-xs text-gray-500">Ümumi</div>
          </div>
        </div>
      </div>
      <div className="space-y-2">
        {data.map((item, index) => (
          <div key={index} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-sm text-gray-600">{item.label}</span>
            <span className="text-sm font-semibold text-gray-900">{item.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PromotionAnalyticsTab() {
  const { t } = useI18n();
  const [analytics, setAnalytics] = useState<PromotionAnalytics | null>(null);
  const [recentPromotions, setRecentPromotions] = useState<PromotionWithListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [analyticsData, promotionsData] = await Promise.all([
        getPromotionAnalytics(),
        getAllPromotions({ limit: 100 }),
      ]);
      setAnalytics(analyticsData);
      setRecentPromotions(promotionsData.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate additional stats
  const extendedStats = useMemo(() => {
    if (!recentPromotions.length) return null;

    // Status distribution
    const statusCounts = recentPromotions.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Type distribution
    const typeCounts = recentPromotions.reduce((acc, p) => {
      acc[p.type] = (acc[p.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate total impressions and clicks
    const totalImpressions = recentPromotions.reduce((sum, p) => sum + (p.meta?.impressions || 0), 0);
    const totalClicks = recentPromotions.reduce((sum, p) => sum + (p.meta?.clicks || 0), 0);
    const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions * 100).toFixed(2) : '0.00';

    return {
      statusCounts,
      typeCounts,
      totalImpressions,
      totalClicks,
      avgCTR,
    };
  }, [recentPromotions]);

  const typeColors: Record<string, string> = {
    HIGHLIGHT: '#f59e0b',
    FEATURED: '#3b82f6',
    TOP_PLACEMENT: '#8b5cf6',
    URGENT: '#ef4444',
  };

  const typeLabels: Record<string, string> = {
    HIGHLIGHT: 'Vurğulama',
    FEATURED: 'Seçilmiş',
    TOP_PLACEMENT: 'Üst Yerləşdirmə',
    URGENT: 'Təcili',
  };

  const statusColors: Record<string, string> = {
    ACTIVE: '#22c55e',
    EXPIRED: '#6b7280',
    INACTIVE: '#ef4444',
    SCHEDULED: '#3b82f6',
  };

  const statusLabels: Record<string, string> = {
    ACTIVE: 'Aktiv',
    EXPIRED: 'Bitmiş',
    INACTIVE: 'Qeyri-aktiv',
    SCHEDULED: 'Planlaşdırılmış',
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} variant="rectangular" height={100} />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton variant="rectangular" height={250} />
          <Skeleton variant="rectangular" height={250} />
        </div>
        <Skeleton variant="rectangular" height={200} />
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
      {/* Refresh Button */}
      <div className="flex justify-end">
        <Button variant="ghost" icon={<RefreshIcon className="w-4 h-4" />} onClick={fetchData}>
          Yenilə
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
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
          title="Görüntülər"
          value={(extendedStats?.totalImpressions || 0).toLocaleString()}
          icon="👁️"
          color="orange"
        />
        <StatCard
          title="Orta CTR"
          value={`${extendedStats?.avgCTR || '0.00'}%`}
          icon="📈"
          color="cyan"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Promotions by Type - Donut Chart */}
        <Card padding="md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Növə görə bölgü</h3>
          {extendedStats?.typeCounts && Object.keys(extendedStats.typeCounts).length > 0 ? (
            <DonutChart
              data={Object.entries(extendedStats.typeCounts).map(([type, count]) => ({
                label: typeLabels[type] || type,
                value: count,
                color: typeColors[type] || '#6b7280',
              }))}
            />
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-500">
              Məlumat yoxdur
            </div>
          )}
        </Card>

        {/* Promotions by Status - Donut Chart */}
        <Card padding="md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Statusa görə bölgü</h3>
          {extendedStats?.statusCounts && Object.keys(extendedStats.statusCounts).length > 0 ? (
            <DonutChart
              data={Object.entries(extendedStats.statusCounts).map(([status, count]) => ({
                label: statusLabels[status] || status,
                value: count,
                color: statusColors[status] || '#6b7280',
              }))}
            />
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-500">
              Məlumat yoxdur
            </div>
          )}
        </Card>
      </div>

      {/* Revenue by Type - Bar Chart */}
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.promotionsByType')} - Gəlir</h3>
        {Object.keys(analytics.byType).length > 0 ? (
          <BarChart
            data={Object.entries(analytics.byType).map(([type, data]) => ({
              label: typeLabels[type] || type,
              value: data.revenue,
              color: typeColors[type] || '#6b7280',
            }))}
            maxValue={Math.max(...Object.values(analytics.byType).map((d) => d.revenue))}
          />
        ) : (
          <div className="h-40 flex items-center justify-center text-gray-500">
            Gəlir məlumatı yoxdur
          </div>
        )}
      </Card>

      {/* Count by Type - Bar Chart */}
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.promotionsByType')} - Saylar</h3>
        {Object.keys(analytics.byType).length > 0 ? (
          <BarChart
            data={Object.entries(analytics.byType).map(([type, data]) => ({
              label: typeLabels[type] || type,
              value: data.count,
              color: typeColors[type] || '#6b7280',
            }))}
            maxValue={Math.max(...Object.values(analytics.byType).map((d) => d.count))}
          />
        ) : (
          <div className="h-40 flex items-center justify-center text-gray-500">
            Məlumat yoxdur
          </div>
        )}
      </Card>

      {/* Performance Summary */}
      <Card padding="md">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Performans Xülasəsi</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{analytics.activePromotions}</div>
            <div className="text-sm text-green-800">Aktiv promosiyalar</div>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-600">{analytics.expiredPromotions}</div>
            <div className="text-sm text-gray-600">Bitmiş promosiyalar</div>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{(extendedStats?.totalClicks || 0).toLocaleString()}</div>
            <div className="text-sm text-blue-800">Ümumi kliklər</div>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">
              {analytics.totalPromotions > 0
                ? (analytics.totalRevenue / analytics.totalPromotions).toFixed(2)
                : '0.00'} AZN
            </div>
            <div className="text-sm text-purple-800">Orta gəlir/promosiya</div>
          </div>
        </div>
      </Card>

      {/* Info Box */}
      <Card padding="md" className="bg-blue-50 border-blue-200">
        <div className="flex items-start gap-3">
          <div className="text-2xl">💡</div>
          <div>
            <h4 className="font-semibold text-blue-800">Analitika Məsləhətləri</h4>
            <ul className="mt-2 text-sm text-blue-700 space-y-1 list-disc list-inside">
              <li>CTR (Click-Through Rate) - görüntüləyənlərin neçə faizinin elana klik etdiyini göstərir</li>
              <li>Yüksək CTR, elanın cəlbedici olduğunu bildirir</li>
              <li>FEATURED (Seçilmiş) promosiyalar adətən ən yüksək görüntü sayını alır</li>
              <li>Bitmiş promosiyaların yenilənmə nisbəti müştəri məmnuniyyətini əks etdirir</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
