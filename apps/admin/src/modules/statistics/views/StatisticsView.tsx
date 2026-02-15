import { useEffect, useRef, useState } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getStatistics, Statistics as StatisticsData, getAdvancedStatistics, AdvancedStatistics, exportStatistics } from '../../../lib/api';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useAuth } from '../../../shared/contexts/AuthContext';
import { usePermissions } from '../../../shared/hooks/usePermissions';
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Skeleton, DateRangePicker, Button, DownloadIcon, Tabs } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/utils/apiError';

// Mapping of statistics module IDs to their required permissions
const MODULE_PERMISSION_MAP: Record<string, string[]> = {
  listings: ['listings.read', 'moderation_queue.read'],
  agencies: ['agencies.read'],
  agentlik: ['agencies.read', 'agentlik.read'], // Support custom module names
  users: ['users.read'],
  adminUsers: ['admin_users.manage'],
  roles: ['roles.manage'],
  auditLogs: ['audit_logs.read'],
};

type ViewMode = 'overview' | 'trends' | 'comparison' | 'analytics';

export function StatisticsView() {
  const { t } = useI18n();
  const { isSuperAdmin } = useAuth();
  const { hasAnyPermission, loading: permissionsLoading } = usePermissions();
  const [statistics, setStatistics] = useState<StatisticsData | null>(null);
  const [advancedStats, setAdvancedStats] = useState<AdvancedStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  const [exporting, setExporting] = useState(false);
  const statsRequestIdRef = useRef(0);

  // Check if user has permission for a specific module
  const hasModulePermission = (moduleId: string): boolean => {
    if (isSuperAdmin) return true;
    
    let requiredPermissions = MODULE_PERMISSION_MAP[moduleId];
    
    // If no mapping found, try to infer from module ID
    if (!requiredPermissions || requiredPermissions.length === 0) {
      // Support custom module names like "agentlik" that might map to "agencies"
      const moduleVariations = [
        moduleId.toLowerCase(),
        moduleId.toLowerCase().replace('lik', 'cies'), // agentlik -> agencies
        moduleId.toLowerCase().replace('cies', 'lik'), // agencies -> agentlik
      ];
      
      // Try to find matching permissions for custom module names
      for (const variation of moduleVariations) {
        const mappedPerms = MODULE_PERMISSION_MAP[variation];
        if (mappedPerms && mappedPerms.length > 0) {
          requiredPermissions = mappedPerms;
          break;
        }
      }
      
      // If still no permissions found, check if user has any permission matching the module name
      if (!requiredPermissions || requiredPermissions.length === 0) {
        const moduleName = moduleId.toLowerCase();
        const directPermissions = [
          `${moduleName}.read`,
          `${moduleName}.create`,
          `${moduleName}.update`,
          `${moduleName}.delete`,
          `${moduleName}.manage`,
          moduleName, // Direct module name match
        ];
        return hasAnyPermission(directPermissions);
      }
    }

    // Check any of the required permissions
    if (hasAnyPermission(requiredPermissions)) return true;

    // Also check module-level permissions (e.g., 'agencies' without action)
    const moduleNames = requiredPermissions.map(p => p.split('.')[0]);
    if (hasAnyPermission(moduleNames)) return true;

    // Check for custom module name variations (e.g., "agentlik" should match "agencies" permissions)
    const moduleVariations = moduleNames.flatMap(moduleName => [
      moduleName,
      moduleName.replace('lik', 'cies'),
      moduleName.replace('cies', 'lik'),
    ]);
    if (hasAnyPermission(moduleVariations)) return true;

    // Check any action in the module
    const allModulePermissions = moduleNames.flatMap(moduleName => [
      `${moduleName}.read`,
      `${moduleName}.create`,
      `${moduleName}.update`,
      `${moduleName}.delete`,
      `${moduleName}.manage`,
    ]);
    return hasAnyPermission(allModulePermissions);
  };

  useEffect(() => {
    loadStatistics();
  }, [dateRange]);

  useEffect(() => {
    if (viewMode === 'trends' || viewMode === 'comparison' || viewMode === 'analytics') {
      loadAdvancedStatistics();
    }
  }, [viewMode, dateRange]);

  async function loadStatistics() {
    const requestId = ++statsRequestIdRef.current;
    try {
      setLoading(true);
      setError(null);
      const data = await getStatistics(dateRange.startDate, dateRange.endDate);
      if (requestId !== statsRequestIdRef.current) return;
      setStatistics(data);
    } catch (err: any) {
      console.error('Error loading statistics:', err);
      if (requestId !== statsRequestIdRef.current) return;
      const message = getApiErrorMessage(err, t('errors.generic'));
      if (message) {
        setError(message);
      }
    } finally {
      if (requestId === statsRequestIdRef.current) {
        setLoading(false);
      }
    }
  }

  async function loadAdvancedStatistics() {
    try {
      const data = await getAdvancedStatistics(dateRange.startDate, dateRange.endDate);
      setAdvancedStats(data);
    } catch (err: any) {
      console.error('Error loading advanced statistics:', err);
      // Advanced stats are optional, don't show error
    }
  }

  async function handleExport(format: 'csv' | 'pdf') {
    try {
      setExporting(true);
      const blob = await exportStatistics(format, dateRange.startDate, dateRange.endDate);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `statistics-${dateRange.startDate}-${dateRange.endDate}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Error exporting statistics:', err);
      alert(t('errors.generic'));
    } finally {
      setExporting(false);
    }
  }

  if ((loading && !statistics) || permissionsLoading) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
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
      <div className="py-6 pl-4 sm:pl-6">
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

  const viewTabs = (['overview', 'trends', 'comparison', 'analytics'] as ViewMode[]).map((mode) => ({
    id: mode,
    label: t(`admin.statisticsPage.${mode}`),
  }));

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader
          title={t('admin.statistics')}
          description={t('admin.dashboard')}
        />
        <div className="flex items-center space-x-3">
          <DateRangePicker
            startDate={dateRange.startDate}
            endDate={dateRange.endDate}
            onChange={(start, end) => setDateRange({ startDate: start, endDate: end })}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<DownloadIcon className="w-4 h-4" />}
            onClick={() => handleExport('csv')}
            disabled={exporting}
            iconOnly
            tooltip={t('admin.exportCSV') || 'Export as CSV'}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<DownloadIcon className="w-4 h-4" />}
            onClick={() => handleExport('pdf')}
            disabled={exporting}
            iconOnly
            tooltip={t('admin.exportPDF') || 'Export as PDF'}
          />
        </div>
      </div>

      {/* View Mode Tabs */}
      <Tabs
        tabs={viewTabs}
        activeTab={viewMode}
        onChange={(tabId) => setViewMode(tabId as ViewMode)}
      />

      {/* Overview Tab */}
      {viewMode === 'overview' && (
        <OverviewView statistics={statistics} t={t} hasModulePermission={hasModulePermission} />
      )}

      {/* Trends Tab */}
      {viewMode === 'trends' && (
        <TrendsView statistics={statistics} advancedStats={advancedStats} t={t} />
      )}

      {/* Comparison Tab */}
      {viewMode === 'comparison' && (
        <ComparisonView statistics={statistics} advancedStats={advancedStats} dateRange={dateRange} t={t} />
      )}

      {/* Analytics Tab */}
      {viewMode === 'analytics' && (
        <AnalyticsView advancedStats={advancedStats} t={t} />
      )}
    </div>
  );
}

// Overview View Component
function OverviewView({ statistics, t, hasModulePermission }: { statistics: StatisticsData; t: any; hasModulePermission: (moduleId: string) => boolean }) {
  const allModules = [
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

  // Filter modules based on user permissions
  const modules = allModules.filter(module => hasModulePermission(module.id));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {modules.map((module) => (
        <Card key={module.id}>
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-indigo-50 to-blue-100 rounded-xl text-indigo-600 shadow-sm ring-1 ring-blue-100">
                {module.icon}
              </div>
              <CardTitle>{module.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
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
                        const nameLower = (name ?? '').toLowerCase();
                        let translatedName = name ?? '';
                        if (nameLower === 'verified') translatedName = t('admin.verified');
                        else if (nameLower === 'unverified') translatedName = t('admin.unverified');
                        else if (nameLower === 'active') translatedName = t('admin.active');
                        else if (nameLower === 'inactive') translatedName = t('admin.inactive');
                        else if (nameLower === 'pending') translatedName = t('listings.pending');
                        else if (nameLower === 'approved' || nameLower === 'published') translatedName = t('listings.approved');
                        else if (nameLower === 'rejected') translatedName = t('listings.rejected');
                        return `${translatedName} ${((percent ?? 0) * 100).toFixed(0)}%`;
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
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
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
  );
}

// Trends View Component
function TrendsView({ statistics: _statistics, advancedStats, t }: { statistics: StatisticsData; advancedStats: AdvancedStatistics | null; t: any }) {
  return (
    <div className="space-y-6">
      {advancedStats ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.listingsTrend')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={advancedStats.listings.trends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2} name={t('admin.statisticsPage.current')} />
                  {advancedStats.listings.trends[0]?.previousValue !== undefined && (
                    <Line type="monotone" dataKey="previousValue" stroke="#94A3B8" strokeWidth={2} strokeDasharray="5 5" name={t('admin.statisticsPage.previous')} />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.usersTrend')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={advancedStats.users.trends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="value" stroke="#10B981" strokeWidth={2} name={t('admin.statisticsPage.current')} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.revenueTrend')}</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={advancedStats.financial.revenue}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="value" stroke="#8B5CF6" strokeWidth={2} name={t('admin.statisticsPage.revenue')} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent>
            <div className="text-center py-12 text-gray-500">
              {t('admin.statisticsPage.loadingTrends')}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Comparison View Component
function ComparisonView({ statistics: _statistics, advancedStats, dateRange, t }: { statistics: StatisticsData; advancedStats: AdvancedStatistics | null; dateRange: { startDate: string; endDate: string }; t: any }) {
  // Calculate previous period dates
  const startDate = new Date(dateRange.startDate);
  const endDate = new Date(dateRange.endDate);
  const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const previousStartDate = new Date(startDate);
  previousStartDate.setDate(previousStartDate.getDate() - daysDiff - 1);
  const previousEndDate = new Date(startDate);
  previousEndDate.setDate(previousEndDate.getDate() - 1);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {advancedStats && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.listingsComparison')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{t('admin.statisticsPage.current')}</span>
                  <span className="text-lg font-bold text-indigo-600">{advancedStats.listings.comparison.current}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{t('admin.statisticsPage.previous')}</span>
                  <span className="text-lg font-bold text-gray-600">{advancedStats.listings.comparison.previous}</span>
                </div>
                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{t('admin.statisticsPage.change')}</span>
                    <span className={`text-lg font-bold ${advancedStats.listings.comparison.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {advancedStats.listings.comparison.change >= 0 ? '+' : ''}{advancedStats.listings.comparison.change} ({advancedStats.listings.comparison.changePercent >= 0 ? '+' : ''}{advancedStats.listings.comparison.changePercent.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.usersComparison')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{t('admin.statisticsPage.current')}</span>
                  <span className="text-lg font-bold text-indigo-600">{advancedStats.users.comparison.current}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{t('admin.statisticsPage.previous')}</span>
                  <span className="text-lg font-bold text-gray-600">{advancedStats.users.comparison.previous}</span>
                </div>
                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{t('admin.statisticsPage.change')}</span>
                    <span className={`text-lg font-bold ${advancedStats.users.comparison.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {advancedStats.users.comparison.change >= 0 ? '+' : ''}{advancedStats.users.comparison.change} ({advancedStats.users.comparison.changePercent >= 0 ? '+' : ''}{advancedStats.users.comparison.changePercent.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.revenueComparison')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{t('admin.statisticsPage.current')}</span>
                  <span className="text-lg font-bold text-indigo-600">{advancedStats.financial.comparison.current.toFixed(2)} AZN</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{t('admin.statisticsPage.previous')}</span>
                  <span className="text-lg font-bold text-gray-600">{advancedStats.financial.comparison.previous.toFixed(2)} AZN</span>
                </div>
                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{t('admin.statisticsPage.change')}</span>
                    <span className={`text-lg font-bold ${advancedStats.financial.comparison.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {advancedStats.financial.comparison.change >= 0 ? '+' : ''}{advancedStats.financial.comparison.change.toFixed(2)} AZN ({advancedStats.financial.comparison.changePercent >= 0 ? '+' : ''}{advancedStats.financial.comparison.changePercent.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

// Analytics View Component
function AnalyticsView({ advancedStats, t }: { advancedStats: AdvancedStatistics | null; t: any }) {
  if (!advancedStats) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-12 text-gray-500">
            {t('admin.statisticsPage.loadingAnalytics')}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Popular Listings */}
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.statisticsPage.popularListings')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {advancedStats.listings.popularListings.map((listing) => (
              <div key={listing.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{listing.title}</p>
                  <p className="text-sm text-gray-500">{t('admin.statisticsPage.views')}: {listing.views} | {t('admin.statisticsPage.clicks')}: {listing.clicks}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* User Engagement */}
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.statisticsPage.userEngagement')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-indigo-50 rounded-lg">
              <p className="text-2xl font-bold text-indigo-600">{advancedStats.users.engagement.activeUsers}</p>
              <p className="text-sm text-gray-600 mt-1">{t('admin.statisticsPage.activeUsers')}</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-600">{advancedStats.users.engagement.newUsers}</p>
              <p className="text-sm text-gray-600 mt-1">{t('admin.statisticsPage.newUsers')}</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <p className="text-2xl font-bold text-purple-600">{advancedStats.users.engagement.returningUsers}</p>
              <p className="text-sm text-gray-600 mt-1">{t('admin.statisticsPage.returningUsers')}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Methods */}
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.statisticsPage.paymentMethods')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={advancedStats.financial.paymentMethods}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="method" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#3B82F6" name={t('admin.statisticsPage.count')} />
              <Bar dataKey="amount" fill="#10B981" name={t('admin.statisticsPage.amount')} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
