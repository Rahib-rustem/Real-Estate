'use client';

import { Card, Loading } from '@/design-system';
import type { PromotionAnalytics } from '@/shared/libs/api';

interface PromotionAnalyticsDashboardProps {
  analytics: PromotionAnalytics | null;
  loading: boolean;
}

// Simple stat card component
function StatCard({
  label,
  value,
  subValue,
  color = 'blue',
}: {
  label: string;
  value: string | number;
  subValue?: string;
  color?: 'blue' | 'green' | 'purple' | 'orange';
}) {
  const colorClasses = {
    blue: 'from-blue-50 to-blue-100',
    green: 'from-green-50 to-green-100',
    purple: 'from-purple-50 to-purple-100',
    orange: 'from-orange-50 to-orange-100',
  };

  return (
    <div className={`p-4 rounded-lg bg-gradient-to-br ${colorClasses[color]}`}>
      <div className="text-sm text-gray-600 mb-1">{label}</div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      {subValue && <div className="text-xs text-gray-500 mt-1">{subValue}</div>}
    </div>
  );
}

// Promotion type labels
const PROMOTION_TYPE_LABELS: Record<string, string> = {
  highlight: 'Vurğulanmış',
  featured: 'Seçilmiş',
  top_placement: 'Ən Yuxarı',
};

export function PromotionAnalyticsDashboard({ analytics, loading }: PromotionAnalyticsDashboardProps) {
  if (loading) {
    return (
      <Card className="p-6">
        <Loading />
      </Card>
    );
  }

  if (!analytics) {
    return (
      <Card className="p-6">
        <p className="text-gray-500 text-center">Analitika mövcud deyil</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Ümumi Promosiyalar"
          value={analytics.totalPromotions}
          subValue={`${analytics.activePromotions} aktiv`}
          color="blue"
        />
        <StatCard
          label="Ümumi Göstərilmə"
          value={analytics.totalImpressions.toLocaleString()}
          color="green"
        />
        <StatCard
          label="Ümumi Klik"
          value={analytics.totalClicks.toLocaleString()}
          subValue={`CTR: ${analytics.averageCTR.toFixed(2)}%`}
          color="purple"
        />
        <StatCard
          label="Ümumi Xərc"
          value={`${analytics.totalSpent.toFixed(2)} ₼`}
          color="orange"
        />
      </div>

      {/* By Type Breakdown */}
      {Object.keys(analytics.byType).length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Promosiya Növləri üzrə</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 px-4 font-medium text-gray-600">Növ</th>
                  <th className="text-right py-2 px-4 font-medium text-gray-600">Sayı</th>
                  <th className="text-right py-2 px-4 font-medium text-gray-600">Göstərilmə</th>
                  <th className="text-right py-2 px-4 font-medium text-gray-600">Klik</th>
                  <th className="text-right py-2 px-4 font-medium text-gray-600">CTR</th>
                  <th className="text-right py-2 px-4 font-medium text-gray-600">Xərc</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(analytics.byType).map(([type, data]) => {
                  const ctr = data.impressions > 0 ? (data.clicks / data.impressions) * 100 : 0;
                  return (
                    <tr key={type} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-900">
                        {PROMOTION_TYPE_LABELS[type] || type}
                      </td>
                      <td className="text-right py-3 px-4 text-gray-700">{data.count}</td>
                      <td className="text-right py-3 px-4 text-gray-700">{data.impressions.toLocaleString()}</td>
                      <td className="text-right py-3 px-4 text-gray-700">{data.clicks.toLocaleString()}</td>
                      <td className="text-right py-3 px-4 text-gray-700">{ctr.toFixed(2)}%</td>
                      <td className="text-right py-3 px-4 text-gray-700">{data.spent.toFixed(2)} ₼</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Performance Chart (simplified bar representation) */}
      {analytics.recentPerformance.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Son 7 Gün Performansı</h3>
          <div className="space-y-3">
            {analytics.recentPerformance.map((day, index) => {
              const maxImpressions = Math.max(...analytics.recentPerformance.map(d => d.impressions), 1);
              const barWidth = (day.impressions / maxImpressions) * 100;
              const date = new Date(day.date);
              const dayName = date.toLocaleDateString('az-AZ', { weekday: 'short' });

              return (
                <div key={index} className="flex items-center gap-4">
                  <div className="w-16 text-sm text-gray-600">{dayName}</div>
                  <div className="flex-1">
                    <div className="h-6 bg-gray-100 rounded overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded flex items-center justify-end pr-2"
                        style={{ width: `${Math.max(barWidth, 5)}%` }}
                      >
                        <span className="text-xs text-white font-medium">
                          {day.impressions}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="w-20 text-right text-sm text-gray-600">
                    {day.clicks} klik
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-blue-500 rounded"></div>
              <span>Göstərilmə</span>
            </div>
          </div>
        </Card>
      )}

      {/* Empty state */}
      {analytics.totalPromotions === 0 && (
        <Card className="p-8">
          <div className="text-center">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Hələ promosiya yoxdur</h3>
            <p className="text-gray-600">
              Elanlarınızı promosiya etdikdə burada analitika görünəcək.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
