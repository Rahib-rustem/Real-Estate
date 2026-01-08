import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getStatistics, Statistics as StatisticsData } from '../lib/api';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Skeleton } from '../components';

export function Statistics() {
  const { t } = useI18n();
  const [statistics, setStatistics] = useState<StatisticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStatistics() {
      try {
        setLoading(true);
        setError(null);
        const data = await getStatistics();
        setStatistics(data);
      } catch (err: any) {
        console.error('Error loading statistics:', err);
        setError(err.response?.data?.message || t('errors.generic'));
      } finally {
        setLoading(false);
      }
    }

    loadStatistics();
  }, []);

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <PageHeader title={t('admin.statistics')} description={t('admin.dashboard')} />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <Skeleton variant="text" width="100%" height={20} className="mb-4" />
              <Skeleton variant="text" width="100%" height={16} className="mb-2" />
              <Skeleton variant="text" width="100%" height={16} />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error || !statistics) {
    return (
      <div className="p-6">
        <PageHeader title={t('admin.statistics')} description={t('admin.dashboard')} />
        <Card>
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold text-red-600 mb-2">{t('common.error')}</h2>
            <p className="text-gray-600">{error || t('errors.generic')}</p>
          </div>
        </Card>
      </div>
    );
  }

  // Extendable module configuration
  const modules = [
    {
      id: 'listings',
      title: t('listings.title'),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      stats: [
        { label: t('admin.totalListings'), value: statistics.listings.total, color: 'bg-indigo-500' },
        { label: t('listings.pending'), value: statistics.listings.pending, color: 'bg-yellow-500' },
        { label: t('listings.approved'), value: statistics.listings.published, color: 'bg-green-500' },
        { label: t('listings.rejected'), value: statistics.listings.rejected, color: 'bg-red-500' },
      ],
      chartData: statistics.listings.byStatus,
      chartType: 'pie' as const,
    },
    {
      id: 'agencies',
      title: t('agencies.title'),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      stats: [
        { label: t('admin.totalAgencies'), value: statistics.agencies.total, color: 'bg-purple-500' },
      ],
      chartData: null,
      chartType: null,
    },
    {
      id: 'users',
      title: t('admin.users'),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      stats: [
        { label: t('admin.totalUsers'), value: statistics.users.total, color: 'bg-indigo-500' },
        { label: t('admin.verified'), value: statistics.users.verified, color: 'bg-green-500' },
        { label: t('admin.unverified'), value: statistics.users.unverified, color: 'bg-yellow-500' },
      ],
      chartData: statistics.users.byVerification,
      chartType: 'pie' as const,
    },
    {
      id: 'adminUsers',
      title: t('admin.adminUsers'),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      stats: [
        { label: t('admin.totalUsers'), value: statistics.adminUsers.total, color: 'bg-indigo-600' },
        { label: t('admin.active'), value: statistics.adminUsers.active, color: 'bg-green-500' },
        { label: t('admin.inactive'), value: statistics.adminUsers.inactive, color: 'bg-gray-500' },
      ],
      chartData: statistics.adminUsers.byStatus,
      chartType: 'pie' as const,
    },
    {
      id: 'roles',
      title: `${t('admin.roles')} & ${t('admin.permissions')}`,
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
      stats: [
        { label: t('admin.roles'), value: statistics.roles.total, color: 'bg-purple-600' },
        { label: t('admin.permissions'), value: statistics.roles.withPermissions, color: 'bg-green-500' },
      ],
      chartData: null,
      chartType: null,
    },
    {
      id: 'auditLogs',
      title: t('admin.auditLogs'),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      stats: [
        { label: t('admin.last30Days'), value: statistics.auditLogs.recent30Days, color: 'bg-orange-500' },
      ],
      chartData: statistics.auditLogs.byAction.length > 0 ? statistics.auditLogs.byAction : null,
      chartType: statistics.auditLogs.byAction.length > 0 ? ('bar' as const) : null,
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('admin.statistics')}
        description={t('admin.dashboard')}
      />

      {/* Module Statistics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {modules.map((module) => (
          <Card key={module.id} hover>
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-gradient-to-br from-indigo-50 to-blue-100 rounded-xl text-indigo-600 shadow-sm ring-1 ring-blue-100">
                  {module.icon}
                </div>
                <CardTitle>{module.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>

            {/* Stats Cards */}
            <div className="space-y-3 mb-6">
              {module.stats.map((stat, idx) => (
                <div 
                  key={idx} 
                  className={`flex items-center justify-between p-4 rounded-xl bg-gradient-to-r ${stat.color} bg-opacity-10 border border-${stat.color.replace('bg-', '')}/20 hover:shadow-md transition-all duration-200`}
                >
                  <span className="text-sm font-semibold text-gray-700">{stat.label}</span>
                  <span className={`text-xl font-bold ${stat.color.replace('bg-', 'text-')}`}>
                    {stat.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {/* Charts */}
            {module.chartData && module.chartType === 'pie' && (
              <div className="mt-6 pt-6 border-t border-gray-200/50">
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mr-2"></span>
                  {t('common.status')}
                </h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={module.chartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => {
                        // Translate chart labels (backend sends English names)
                        let translatedName = name;
                        const nameLower = name.toLowerCase();
                        if (nameLower === 'verified' || name === 'təsdiqlənmiş') {
                          translatedName = t('admin.verified');
                        } else if (nameLower === 'unverified' || name === 'təsdiqlənməmiş') {
                          translatedName = t('admin.unverified');
                        } else if (nameLower === 'active' || name === 'aktiv') {
                          translatedName = t('admin.active');
                        } else if (nameLower === 'inactive' || name === 'qeyri-aktiv') {
                          translatedName = t('admin.inactive');
                        } else if (nameLower === 'pending' || name === 'gözləyir') {
                          translatedName = t('listings.pending');
                        } else if (nameLower === 'approved' || nameLower === 'published' || name === 'təsdiqləndi') {
                          translatedName = t('listings.approved');
                        } else if (nameLower === 'rejected' || name === 'rədd edildi') {
                          translatedName = t('listings.rejected');
                        } else if (nameLower === 'draft') {
                          translatedName = t('listings.draft');
                        }
                        return `${translatedName} ${(percent * 100).toFixed(0)}%`;
                      }}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {module.chartData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color || '#8884d8'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {module.chartData && module.chartType === 'bar' && (
              <div className="mt-6 pt-6 border-t border-gray-200/50">
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mr-2"></span>
                  {t('common.actions')}
                </h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={module.chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="name" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      tickFormatter={(value) => {
                        // Translate action names in bar chart
                        const valueLower = value.toLowerCase();
                        if (valueLower.includes('approved') || valueLower.includes('published')) {
                          return t('listings.approved');
                        } else if (valueLower.includes('rejected')) {
                          return t('listings.rejected');
                        } else if (valueLower.includes('created')) {
                          return t('admin.actionCreated');
                        } else if (valueLower.includes('updated')) {
                          return t('admin.actionUpdated');
                        } else if (valueLower.includes('deleted')) {
                          return t('admin.actionDeleted');
                        }
                        return value;
                      }}
                    />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3B82F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

