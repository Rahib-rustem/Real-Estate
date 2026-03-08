import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { getStatistics, Statistics as StatisticsData, getAdvancedStatistics, AdvancedStatistics, exportStatistics } from '@/lib/api';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useToast } from '@/shared/contexts/ToastContext';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Skeleton, DateRangePicker, Button, DownloadIcon, Tabs, EmptyState, RefreshIcon } from '@/shared/components';
import { getApiErrorMessage } from '@/shared/utils/apiError';

// Shared chart styling for consistency
const TOOLTIP_STYLE = { borderRadius: 8, border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', zIndex: 50 };
const CHART_MARGIN = { top: 16, right: 24, left: 8, bottom: 24 };

// Map Tailwind color classes to border/text variants (avoids dynamic class purging)
// Format date for chart axis (e.g. "2025-01-15" -> "15 Jan" or "15.01")
function formatChartDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const day = d.getDate();
  const month = d.toLocaleDateString('en-US', { month: 'short' });
  return `${day} ${month}`;
}

// Centralized status/action label translation for charts (DRY, consistency)
function translateStatus(value: string | undefined, t: (key: string) => string): string {
  const v = (value ?? '').toString().toLowerCase();
  const map: Record<string, string> = {
    verified: 'admin.verified',
    unverified: 'admin.unverified',
    active: 'admin.active',
    inactive: 'admin.inactive',
    pending: 'listings.pending',
    approved: 'listings.approved',
    published: 'listings.approved',
    rejected: 'listings.rejected',
    draft: 'listings.draft',
    open: 'admin.statisticsPage.open',
    'in progress': 'admin.statisticsPage.inProgress',
    resolved: 'admin.statisticsPage.resolved',
    closed: 'admin.statisticsPage.closed',
  };
  const key = map[v];
  if (key) return t(key);
  return value ?? '';
}

const STAT_COLOR_MAP: Record<string, { bg: string; border: string; text: string }> = {
  'bg-indigo-500': { bg: 'bg-indigo-500', border: 'border-indigo-500/20', text: 'text-indigo-500' },
  'bg-indigo-600': { bg: 'bg-indigo-600', border: 'border-indigo-600/20', text: 'text-indigo-600' },
  'bg-yellow-500': { bg: 'bg-yellow-500', border: 'border-yellow-500/20', text: 'text-yellow-500' },
  'bg-green-500': { bg: 'bg-green-500', border: 'border-green-500/20', text: 'text-green-500' },
  'bg-red-500': { bg: 'bg-red-500', border: 'border-red-500/20', text: 'text-red-500' },
  'bg-purple-500': { bg: 'bg-purple-500', border: 'border-purple-500/20', text: 'text-purple-500' },
  'bg-purple-600': { bg: 'bg-purple-600', border: 'border-purple-600/20', text: 'text-purple-600' },
  'bg-gray-500': { bg: 'bg-gray-500', border: 'border-gray-500/20', text: 'text-gray-500' },
  'bg-orange-500': { bg: 'bg-orange-500', border: 'border-orange-500/20', text: 'text-orange-500' },
  'bg-blue-500': { bg: 'bg-blue-500', border: 'border-blue-500/20', text: 'text-blue-500' },
};

// Mapping of statistics module IDs to their required permissions
const MODULE_PERMISSION_MAP: Record<string, string[]> = {
  listings: ['listings.read', 'moderation_queue.read'],
  agencies: ['agencies.read'],
  agentlik: ['agencies.read', 'agentlik.read'],
  users: ['users.read'],
  adminUsers: ['admin_users.manage'],
  roles: ['roles.manage'],
  auditLogs: ['audit_logs.read'],
  businessApplications: ['business_applications.read'],
  residentialComplexes: ['listings.read'],
  supportTickets: ['support.read'],
  transactions: ['transactions.read'],
  newsletterSubscribers: ['newsletter_subscribers.read'],
  packages: ['listings.read'],
  promotions: ['promotions.read'],
  trials: ['listings.read'],
  locations: ['locations.read'],
};

type ViewMode = 'overview' | 'trends' | 'comparison' | 'analytics';

export function StatisticsView() {
  const { t } = useI18n();
  const { isSuperAdmin } = useAuth();
  const { showToast } = useToast();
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
  const [advancedStatsLoading, setAdvancedStatsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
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

  const loadStatistics = useCallback(async () => {
    const requestId = ++statsRequestIdRef.current;
    try {
      setLoading(true);
      setError(null);
      const data = await getStatistics(dateRange.startDate, dateRange.endDate);
      if (requestId !== statsRequestIdRef.current) return;
      setStatistics(data);
      setLastUpdated(new Date());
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
  }, [dateRange.startDate, dateRange.endDate, t]);

  const loadAdvancedStatistics = useCallback(async () => {
    try {
      setAdvancedStatsLoading(true);
      const data = await getAdvancedStatistics(dateRange.startDate, dateRange.endDate);
      setAdvancedStats(data);
    } catch (err: any) {
      console.error('Error loading advanced statistics:', err);
      // Advanced stats are optional, don't show error
    } finally {
      setAdvancedStatsLoading(false);
    }
  }, [dateRange.startDate, dateRange.endDate]);

  useEffect(() => {
    loadStatistics();
  }, [loadStatistics]);

  useEffect(() => {
    if (viewMode === 'trends' || viewMode === 'comparison' || viewMode === 'analytics') {
      loadAdvancedStatistics();
    }
  }, [viewMode, loadAdvancedStatistics]);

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
      showToast(t('admin.statisticsPage.exportSuccess'), 'success');
    } catch (err: any) {
      console.error('Error exporting statistics:', err);
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title={t('admin.statistics')}
          description={t('admin.statisticsDescription')}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshIcon className="w-4 h-4" />}
            onClick={() => loadStatistics()}
            disabled={loading}
            iconOnly
            tooltip={t('common.refresh')}
          />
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
            tooltip={t('admin.exportCSV')}
          >
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<DownloadIcon className="w-4 h-4" />}
            onClick={() => handleExport('pdf')}
            disabled={exporting}
            tooltip={t('admin.exportPDF')}
          >
            PDF
          </Button>
        </div>
      </div>

      {/* Date range & last updated */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-gray-500">
        <span>
          {t('admin.statisticsPage.dataFor')}: {dateRange.startDate} — {dateRange.endDate}
        </span>
        {lastUpdated && (
          <span>
            {t('admin.statisticsPage.lastUpdated')}: {lastUpdated.toLocaleTimeString()}
          </span>
        )}
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {hasModulePermission('listings') && (
          <Link to="/moderation-queue" className="block">
            <Card hover className="p-4">
              <p className="text-sm font-medium text-gray-600">{t('admin.totalListings')}</p>
              <p className="text-2xl font-bold text-indigo-600 mt-1">{statistics.listings.total.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">{t('listings.pending')}: {statistics.listings.pending}</p>
            </Card>
          </Link>
        )}
        {hasModulePermission('agencies') && (
          <Link to="/agencies" className="block">
            <Card hover className="p-4">
              <p className="text-sm font-medium text-gray-600">{t('agencies.title')}</p>
              <p className="text-2xl font-bold text-purple-600 mt-1">{statistics.agencies.total.toLocaleString()}</p>
            </Card>
          </Link>
        )}
        {hasModulePermission('users') && (
          <Link to="/users" className="block">
            <Card hover className="p-4">
              <p className="text-sm font-medium text-gray-600">{t('admin.users')}</p>
              <p className="text-2xl font-bold text-indigo-600 mt-1">{statistics.users.total.toLocaleString()}</p>
            </Card>
          </Link>
        )}
        {hasModulePermission('auditLogs') && (
          <Link to="/audit-logs" className="block">
            <Card hover className="p-4">
              <p className="text-sm font-medium text-gray-600">{t('admin.auditLogs')}</p>
              <p className="text-2xl font-bold text-orange-600 mt-1">{statistics.auditLogs.recent30Days.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">{t('admin.last30Days')}</p>
            </Card>
          </Link>
        )}
        {hasModulePermission('businessApplications') && statistics.businessApplications && (
          <Link to="/business-applications" className="block">
            <Card hover className="p-4">
              <p className="text-sm font-medium text-gray-600">{t('admin.statisticsPage.businessApplications')}</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{statistics.businessApplications.pending.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">{t('listings.pending')}</p>
            </Card>
          </Link>
        )}
        {hasModulePermission('supportTickets') && statistics.supportTickets && (
          <Link to="/support-tickets" className="block">
            <Card hover className="p-4">
              <p className="text-sm font-medium text-gray-600">{t('admin.supportTickets')}</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{(statistics.supportTickets.open + statistics.supportTickets.inProgress).toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">{t('admin.statisticsPage.open')}</p>
            </Card>
          </Link>
        )}
        {hasModulePermission('transactions') && statistics.transactions && (
          <Link to="/transactions" className="block">
            <Card hover className="p-4">
              <p className="text-sm font-medium text-gray-600">{t('admin.transactions')}</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{Math.round(statistics.transactions.totalRevenue ?? 0).toLocaleString()} AZN</p>
              <p className="text-xs text-gray-500 mt-1">{t('admin.statisticsPage.totalRevenue')}</p>
            </Card>
          </Link>
        )}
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
        <TrendsView statistics={statistics} advancedStats={advancedStats} advancedStatsLoading={advancedStatsLoading} t={t} />
      )}

      {/* Comparison Tab */}
      {viewMode === 'comparison' && (
        <ComparisonView statistics={statistics} advancedStats={advancedStats} advancedStatsLoading={advancedStatsLoading} dateRange={dateRange} t={t} />
      )}

      {/* Analytics Tab */}
      {viewMode === 'analytics' && (
        <AnalyticsView advancedStats={advancedStats} advancedStatsLoading={advancedStatsLoading} t={t} />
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
      link: '/moderation-queue',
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
      chartType: 'bar' as const,
    },
    {
      id: 'agencies',
      title: t('agencies.title'),
      link: '/agencies',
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
      link: '/users',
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
      chartType: 'bar' as const,
    },
    {
      id: 'adminUsers',
      title: t('admin.adminUsers'),
      link: '/admin-users',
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
      chartType: 'bar' as const,
    },
    {
      id: 'roles',
      title: `${t('admin.roles')} & ${t('admin.permissions')}`,
      link: '/roles-permissions',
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
      link: '/audit-logs',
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
    ...(statistics.businessApplications
      ? [
          {
            id: 'businessApplications',
            title: t('admin.statisticsPage.businessApplications'),
            link: '/business-applications',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            ),
            stats: [
              { label: t('admin.statisticsPage.pending'), value: statistics.businessApplications.pending, color: 'bg-yellow-500' },
              { label: t('listings.approved'), value: statistics.businessApplications.approved, color: 'bg-green-500' },
              { label: t('listings.rejected'), value: statistics.businessApplications.rejected, color: 'bg-red-500' },
            ],
            chartData: statistics.businessApplications.byStatus,
            chartType: 'bar' as const,
          },
        ]
      : []),
    ...(statistics.residentialComplexes
      ? [
          {
            id: 'residentialComplexes',
            title: t('admin.residentialComplexes'),
            link: '/residential-complexes',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            ),
            stats: [{ label: t('admin.totalResidentialComplexes'), value: statistics.residentialComplexes.total, color: 'bg-indigo-500' }],
            chartData: null,
            chartType: null,
          },
        ]
      : []),
    ...(statistics.supportTickets
      ? [
          {
            id: 'supportTickets',
            title: t('admin.supportTickets'),
            link: '/support-tickets',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ),
            stats: [
              { label: t('admin.statisticsPage.open'), value: statistics.supportTickets.open, color: 'bg-blue-500' },
              { label: t('admin.statisticsPage.inProgress'), value: statistics.supportTickets.inProgress, color: 'bg-yellow-500' },
              { label: t('admin.statisticsPage.resolved'), value: statistics.supportTickets.resolved, color: 'bg-green-500' },
              { label: t('admin.statisticsPage.closed'), value: statistics.supportTickets.closed, color: 'bg-gray-500' },
            ],
            chartData: statistics.supportTickets.byStatus,
            chartType: 'bar' as const,
          },
        ]
      : []),
    ...(statistics.transactions
      ? [
          {
            id: 'transactions',
            title: t('admin.transactions'),
            link: '/transactions',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            ),
            stats: [
              { label: t('admin.statisticsPage.totalTransactions'), value: statistics.transactions.total, color: 'bg-indigo-500' },
              { label: t('admin.statisticsPage.completed'), value: statistics.transactions.completed, color: 'bg-green-500' },
              { label: `${t('admin.statisticsPage.totalRevenue')} (AZN)`, value: Math.round(statistics.transactions.totalRevenue), color: 'bg-purple-500' },
            ],
            chartData: null,
            chartType: null,
          },
        ]
      : []),
    ...(statistics.newsletterSubscribers
      ? [
          {
            id: 'newsletterSubscribers',
            title: t('admin.newsletterSubscribers'),
            link: '/newsletter-subscribers',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            ),
            stats: [{ label: t('admin.statisticsPage.subscribers'), value: statistics.newsletterSubscribers.total, color: 'bg-indigo-500' }],
            chartData: null,
            chartType: null,
          },
        ]
      : []),
    ...(statistics.packages
      ? [
          {
            id: 'packages',
            title: t('admin.packages'),
            link: '/packages',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            ),
            stats: [
              { label: t('admin.statisticsPage.activeSubscriptions'), value: statistics.packages.activeSubscriptions, color: 'bg-green-500' },
              { label: t('admin.statisticsPage.pendingSubscriptions'), value: statistics.packages.pendingSubscriptions, color: 'bg-yellow-500' },
            ],
            chartData: null,
            chartType: null,
          },
        ]
      : []),
    ...(statistics.promotions
      ? [
          {
            id: 'promotions',
            title: t('admin.promotions'),
            link: '/promotions',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            ),
            stats: [{ label: t('admin.statisticsPage.activePromotions'), value: statistics.promotions.active, color: 'bg-purple-500' }],
            chartData: null,
            chartType: null,
          },
        ]
      : []),
    ...(statistics.trials
      ? [
          {
            id: 'trials',
            title: t('admin.statisticsPage.trials'),
            link: '/trials',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ),
            stats: [
              { label: t('admin.statisticsPage.totalTrials'), value: statistics.trials.total, color: 'bg-indigo-500' },
              { label: t('admin.active'), value: statistics.trials.active, color: 'bg-green-500' },
              { label: t('admin.statisticsPage.expired'), value: statistics.trials.expired, color: 'bg-gray-500' },
              { label: t('admin.statisticsPage.converted'), value: statistics.trials.converted, color: 'bg-purple-500' },
            ],
            chartData: null,
            chartType: null,
          },
        ]
      : []),
    ...(statistics.locations
      ? [
          {
            id: 'locations',
            title: t('admin.locations'),
            link: '/locations',
            icon: (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            ),
            stats: [
              { label: t('admin.statisticsPage.cities'), value: statistics.locations.cities, color: 'bg-indigo-500' },
              { label: t('admin.statisticsPage.districts'), value: statistics.locations.districts, color: 'bg-purple-500' },
            ],
            chartData: null,
            chartType: null,
          },
        ]
      : []),
  ];

  // Filter modules based on user permissions
  const modules = allModules.filter(module => hasModulePermission(module.id));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {modules.map((module) => {
        const cardContent = (
          <Card hover={!!module.link}>
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-indigo-50 to-blue-100 rounded-xl text-indigo-600 shadow-sm ring-1 ring-blue-100">
                {module.icon}
              </div>
              <CardTitle>{module.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
              {module.stats.map((stat, idx) => {
                const colorClasses = STAT_COLOR_MAP[stat.color] || STAT_COLOR_MAP['bg-indigo-500'];
                return (
                  <div
                    key={idx}
                    className={`flex flex-col justify-center p-3 rounded-lg border ${colorClasses.border} bg-gradient-to-br from-white to-gray-50/50`}
                  >
                    <span className="text-xs font-medium text-gray-500 truncate">{stat.label}</span>
                    <span className={`text-lg font-bold ${colorClasses.text} mt-0.5`}>
                      {stat.value.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            {module.chartData && module.chartType === 'bar' && (
              <div className="mt-4 pt-4 border-t border-gray-200/50 flex flex-col items-center w-full">
                {module.chartData.length === 0 ? (
                  <EmptyState title={t('common.noData')} size="sm" />
                ) : (
                <>
                <h3 id={`chart-title-${module.id}`} className="text-sm font-semibold text-gray-700 mb-3 w-full flex items-center">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mr-2" aria-hidden />
                  {module.id === 'auditLogs' ? t('common.actions') : t('common.status')}
                </h3>
                <div
                  className="w-full min-w-0 overflow-x-auto overflow-y-hidden"
                  style={{ minHeight: 240 }}
                  role="img"
                  aria-label={`${module.title}: ${module.chartData.map((e: { name: string; value: number }) => `${translateStatus(e.name, t)} ${e.value}`).join(', ')}`}
                >
                  <ResponsiveContainer width="100%" height={240} minHeight={200}>
                    <BarChart data={module.chartData} layout="vertical" margin={CHART_MARGIN}>
                      <CartesianGrid strokeDasharray="3 3" horizontal vertical={false} stroke="#e5e7eb" />
                      <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => v.toLocaleString()} width={48} />
                      <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} interval={0} tickFormatter={(v) => translateStatus(v, t)} />
                      <Tooltip
                        cursor={{ fill: 'rgba(59, 130, 246, 0.08)' }}
                        formatter={(value: number | undefined) => [(value ?? 0).toLocaleString(), '']}
                        contentStyle={TOOLTIP_STYLE}
                        labelFormatter={(name) => translateStatus(name, t)}
                      />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={28} isAnimationActive>
                        {module.chartData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={(entry as { color?: string }).color || '#3b82f6'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        );
        return (
          <div key={module.id}>
            {module.link ? (
              <Link to={module.link} className="block">
                {cardContent}
              </Link>
            ) : (
              cardContent
            )}
          </div>
        );
      })}
    </div>
  );
}

// Trends View Component
function TrendsView({ advancedStats, advancedStatsLoading, t }: { statistics: StatisticsData; advancedStats: AdvancedStatistics | null; advancedStatsLoading: boolean; t: any }) {
  if (advancedStatsLoading && !advancedStats) {
    return (
      <div className="space-y-6">
        {[1, 2].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton variant="text" width="40%" height={24} />
            </CardHeader>
            <CardContent>
              <Skeleton variant="rectangular" width="100%" height={300} />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {advancedStats ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.listingsTrend')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center">
              <div className="w-full max-w-full min-w-0" role="img" aria-label={t('admin.statisticsPage.listingsTrend')}>
                <ResponsiveContainer width="100%" height={300} minHeight={250}>
                  <LineChart data={advancedStats.listings.trends} margin={CHART_MARGIN}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="date" tickFormatter={formatChartDate} tick={{ fontSize: 11 }} />
                  <YAxis width={48} tickFormatter={(v) => (v != null ? v.toLocaleString() : '')} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number | undefined) => (v != null ? v.toLocaleString() : '')} labelFormatter={formatChartDate} contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ paddingTop: 8 }} />
                  <Line type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2} name={t('admin.statisticsPage.current')} dot={{ r: 3 }} />
                  {advancedStats.listings.trends[0]?.previousValue !== undefined && (
                    <Line type="monotone" dataKey="previousValue" stroke="#94A3B8" strokeWidth={2} strokeDasharray="5 5" name={t('admin.statisticsPage.previous')} dot={{ r: 3 }} />
                  )}
                </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.usersTrend')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center">
              <div className="w-full max-w-full min-w-0" role="img" aria-label={t('admin.statisticsPage.usersTrend')}>
                <ResponsiveContainer width="100%" height={300} minHeight={250}>
                  <LineChart data={advancedStats.users.trends} margin={CHART_MARGIN}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="date" tickFormatter={formatChartDate} tick={{ fontSize: 11 }} />
                  <YAxis width={48} tickFormatter={(v) => (v != null ? v.toLocaleString() : '')} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number | undefined) => (v != null ? v.toLocaleString() : '')} labelFormatter={formatChartDate} contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ paddingTop: 8 }} />
                  <Line type="monotone" dataKey="value" stroke="#10B981" strokeWidth={2} name={t('admin.statisticsPage.current')} />
                </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.statisticsPage.revenueTrend')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center">
              <div className="w-full max-w-full min-w-0" role="img" aria-label={t('admin.statisticsPage.revenueTrend')}>
                <ResponsiveContainer width="100%" height={300} minHeight={250}>
                  <LineChart data={advancedStats.financial.revenue} margin={CHART_MARGIN}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="date" tickFormatter={formatChartDate} tick={{ fontSize: 11 }} />
                  <YAxis width={50} tickFormatter={(v) => (v != null ? v.toLocaleString() : '')} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number | undefined) => (v != null ? `${v.toLocaleString()} AZN` : '')} labelFormatter={formatChartDate} contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ paddingTop: 8 }} />
                  <Line type="monotone" dataKey="value" stroke="#8B5CF6" strokeWidth={2} name={t('admin.statisticsPage.revenue')} />
                </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent>
            <EmptyState
              title={t('common.noData')}
              description={t('admin.statisticsPage.noTrendsData')}
              size="md"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Comparison View Component
function ComparisonView({ advancedStats, advancedStatsLoading, dateRange, t }: { statistics: StatisticsData; advancedStats: AdvancedStatistics | null; advancedStatsLoading: boolean; dateRange: { startDate: string; endDate: string }; t: any }) {
  // Calculate previous period dates
  const startDate = new Date(dateRange.startDate);
  const endDate = new Date(dateRange.endDate);
  const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const previousStartDate = new Date(startDate);
  previousStartDate.setDate(previousStartDate.getDate() - daysDiff - 1);
  const previousEndDate = new Date(startDate);
  previousEndDate.setDate(previousEndDate.getDate() - 1);

  if (advancedStatsLoading && !advancedStats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton variant="text" width="60%" height={24} />
            </CardHeader>
            <CardContent>
              <Skeleton variant="text" width="100%" height={20} className="mb-3" />
              <Skeleton variant="text" width="100%" height={20} className="mb-3" />
              <Skeleton variant="text" width="100%" height={20} />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!advancedStats) {
    return (
      <Card>
        <CardContent>
          <EmptyState
            title={t('common.noData')}
            description={t('admin.statisticsPage.noComparisonData')}
            size="md"
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                    <span className={`text-lg font-bold ${(advancedStats.listings.comparison.change ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {(advancedStats.listings.comparison.change ?? 0) >= 0 ? '+' : ''}{advancedStats.listings.comparison.change ?? 0} ({(advancedStats.listings.comparison.changePercent ?? 0) >= 0 ? '+' : ''}{(advancedStats.listings.comparison.changePercent ?? 0).toFixed(1)}%)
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
                    <span className={`text-lg font-bold ${(advancedStats.users.comparison.change ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {(advancedStats.users.comparison.change ?? 0) >= 0 ? '+' : ''}{advancedStats.users.comparison.change ?? 0} ({(advancedStats.users.comparison.changePercent ?? 0) >= 0 ? '+' : ''}{(advancedStats.users.comparison.changePercent ?? 0).toFixed(1)}%)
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
                  <span className="text-lg font-bold text-indigo-600">{(advancedStats.financial.comparison.current ?? 0).toFixed(2)} AZN</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{t('admin.statisticsPage.previous')}</span>
                  <span className="text-lg font-bold text-gray-600">{(advancedStats.financial.comparison.previous ?? 0).toFixed(2)} AZN</span>
                </div>
                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{t('admin.statisticsPage.change')}</span>
                    <span className={`text-lg font-bold ${(advancedStats.financial.comparison.change ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {(advancedStats.financial.comparison.change ?? 0) >= 0 ? '+' : ''}{(advancedStats.financial.comparison.change ?? 0).toFixed(2)} AZN ({(advancedStats.financial.comparison.changePercent ?? 0) >= 0 ? '+' : ''}{(advancedStats.financial.comparison.changePercent ?? 0).toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
      </>
    </div>
  );
}

// Analytics View Component
function AnalyticsView({ advancedStats, advancedStatsLoading, t }: { advancedStats: AdvancedStatistics | null; advancedStatsLoading: boolean; t: any }) {
  if (advancedStatsLoading && !advancedStats) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton variant="text" width="50%" height={24} />
            </CardHeader>
            <CardContent>
              <Skeleton variant="rectangular" width="100%" height={200} />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!advancedStats) {
    return (
      <Card>
        <CardContent>
          <EmptyState
            title={t('common.noData')}
            description={t('admin.statisticsPage.noAnalyticsData')}
            size="md"
          />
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
          {advancedStats.listings.popularListings.length > 0 ? (
            <div className="space-y-3">
              {advancedStats.listings.popularListings.map((listing) => (
                <Link key={listing.id} to={`/listings/${listing.id}`} className="block">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{listing.title}</p>
                      <p className="text-sm text-gray-500">{t('admin.statisticsPage.views')}: {listing.views.toLocaleString()} | {t('admin.statisticsPage.clicks')}: {listing.clicks.toLocaleString()}</p>
                    </div>
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title={t('admin.statisticsPage.noPopularListings')} size="sm" />
          )}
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
        <CardContent className="flex flex-col items-center">
          {advancedStats.financial.paymentMethods?.length > 0 ? (
            <div className="w-full max-w-full min-w-0 overflow-x-auto" role="img" aria-label={t('admin.statisticsPage.paymentMethods')}>
              <ResponsiveContainer width="100%" height={300} minHeight={250}>
                <BarChart data={advancedStats.financial.paymentMethods} margin={{ ...CHART_MARGIN, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="method" angle={-25} textAnchor="end" height={60} tick={{ fontSize: 11 }} interval={0} />
                  <YAxis width={50} tickFormatter={(v) => (v != null ? v.toLocaleString() : '')} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number | undefined, name?: string) => [name === 'amount' && v != null ? `${v.toLocaleString()} AZN` : (v != null ? v.toLocaleString() : ''), name ?? '']} contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ paddingTop: 8 }} />
                  <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} name={t('admin.statisticsPage.count')} />
                  <Bar dataKey="amount" fill="#10B981" radius={[4, 4, 0, 0]} name={t('admin.statisticsPage.amount')} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title={t('admin.statisticsPage.noPaymentMethods')} size="sm" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
