import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../shared/contexts/I18nContext';
import { useAuth } from '../shared/contexts/AuthContext';
import { useSidebarPendingCounts } from '../shared/hooks/useSidebarPendingCounts';
import { usePermissions } from '../shared/hooks/usePermissions';
import { getStatistics, Statistics } from '../lib/api';
import { getModerationQueue } from '../lib/api';
import { ListingResponse } from '@apartments/shared';
import { Button, Skeleton } from '../shared/components';

const KPI_CONFIG = [
  {
    path: '/moderation-queue',
    icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
    gradient: 'from-violet-500 to-purple-600',
    ring: 'ring-violet-500/20',
    bg: 'bg-gradient-to-br from-violet-50 to-purple-50',
  },
  {
    path: '/business-applications',
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    gradient: 'from-amber-500 to-orange-600',
    ring: 'ring-amber-500/20',
    bg: 'bg-gradient-to-br from-amber-50 to-orange-50',
  },
  {
    path: '/support-tickets',
    icon: 'M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z',
    gradient: 'from-sky-500 to-blue-600',
    ring: 'ring-sky-500/20',
    bg: 'bg-gradient-to-br from-sky-50 to-blue-50',
  },
  {
    path: '/packages',
    icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
    gradient: 'from-emerald-500 to-teal-600',
    ring: 'ring-emerald-500/20',
    bg: 'bg-gradient-to-br from-emerald-50 to-teal-50',
  },
];

export function Home() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { counts: pendingCounts } = useSidebarPendingCounts();
  const { hasPermission } = usePermissions();
  const [stats, setStats] = useState<Statistics | null>(null);
  const [recentListings, setRecentListings] = useState<ListingResponse[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [listingsLoading, setListingsLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        setStatsLoading(true);
        const data = await getStatistics();
        setStats(data);
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      } finally {
        setStatsLoading(false);
      }
    }
    loadStats();
  }, []);

  const canViewRecentListings = hasPermission('moderation_queue.read') || hasPermission('listings.read');

  useEffect(() => {
    if (!canViewRecentListings) return;
    async function loadRecentListings() {
      try {
        setListingsLoading(true);
        const response = await getModerationQueue(undefined, 1, 5);
        setRecentListings(response.data || []);
      } catch (err) {
        console.error('Error loading recent listings:', err);
      } finally {
        setListingsLoading(false);
      }
    }
    loadRecentListings();
  }, [canViewRecentListings]);

  const displayName = user?.profileData?.firstName || user?.profileData?.lastName || user?.profileData?.email || user?.mobileNumber || t('admin.dashboard');

  const quickActions = [
    { ...KPI_CONFIG[0], label: t('listings.moderationQueue'), count: pendingCounts.moderationQueue },
    { ...KPI_CONFIG[1], label: t('admin.statisticsPage.businessApplications') || 'Business Applications', count: pendingCounts.businessApplications },
    { ...KPI_CONFIG[2], label: t('admin.supportTickets'), count: pendingCounts.supportTickets },
    { ...KPI_CONFIG[3], label: t('admin.packages'), count: pendingCounts.packageSubscriptions },
  ];

  const statItems = [
    { label: t('admin.totalListings'), value: stats?.listings?.total },
    { label: t('admin.activeUsers'), value: stats?.users?.total },
    { label: t('admin.totalAgencies') || t('agencies.title'), value: stats?.agencies?.total },
    { label: t('admin.totalResidentialComplexes'), value: stats?.residentialComplexes?.total },
  ];

  const features = [
    { path: '/statistics', title: t('admin.statistics'), description: t('admin.statisticsDescription'), permission: 'statistics.read' },
    { path: '/moderation-queue', title: t('listings.moderationQueue'), description: t('admin.moderationDescription'), permission: 'moderation_queue.read' },
    { path: '/agencies', title: t('agencies.title'), description: t('admin.agenciesDescription'), permission: 'agencies.read' },
    { path: '/users', title: t('admin.users'), description: t('admin.usersDescription'), permission: 'users.read' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Welcome header */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            {t('admin.welcomeBack', { name: displayName })}
          </h1>
          <p className="mt-2 text-slate-600 text-lg max-w-2xl">
            {t('admin.platformDescription')}
          </p>
        </div>

        {/* Pending items - primary KPI cards */}
        <section className="mb-12">
          <h2 className="text-base font-semibold text-slate-800 mb-5">{t('admin.pendingItems')}</h2>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
            {quickActions.map((action) => (
              <Link key={action.path} to={action.path}>
                <div
                  className={`group relative overflow-hidden rounded-2xl ${action.bg} border border-slate-200/80 p-6 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 hover:-translate-y-0.5`}
                >
                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.gradient} flex items-center justify-center shadow-lg ring-4 ${action.ring}`}>
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={action.icon} />
                      </svg>
                    </div>
                    <span className="text-3xl font-bold text-slate-800 tabular-nums group-hover:scale-105 transition-transform">
                      {action.count}
                    </span>
                  </div>
                  <p className="mt-4 text-sm font-medium text-slate-600 line-clamp-2">{action.label}</p>
                  <div className="mt-3 flex items-center text-sm font-medium text-slate-500 group-hover:text-slate-700">
                    <span>{t('admin.viewAll')}</span>
                    <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Platform overview stats */}
        <section className="mb-12">
          <h2 className="text-base font-semibold text-slate-800 mb-5">{t('admin.statistics')}</h2>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {statItems.map((stat, index) => (
              <div
                key={index}
                className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm"
              >
                {statsLoading ? (
                  <Skeleton variant="text" width={72} height={36} className="mb-2" />
                ) : (
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    {stat.value?.toLocaleString() ?? '—'}
                  </p>
                )}
                <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Quick access + Recent activity */}
        <div className="grid xl:grid-cols-3 gap-8">
          {/* Quick access */}
          <section className={canViewRecentListings ? 'xl:col-span-1' : 'xl:col-span-3'}>
            <h2 className="text-base font-semibold text-slate-800 mb-5">{t('admin.platformFeatures')}</h2>
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
              {features.map((feature, index) => {
                const canAccess = !feature.permission || hasPermission(feature.permission);
                return (
                  <div
                    key={index}
                    onClick={canAccess ? () => navigate(feature.path) : undefined}
                    onKeyDown={canAccess ? (e) => e.key === 'Enter' && navigate(feature.path) : undefined}
                    role={canAccess ? 'button' : undefined}
                    tabIndex={canAccess ? 0 : undefined}
                    className={`flex items-center gap-4 px-5 py-4 border-b border-slate-100 last:border-0 ${canAccess ? 'hover:bg-slate-50 cursor-pointer transition-colors' : 'opacity-50'}`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{feature.title}</p>
                      <p className="text-sm text-slate-500 truncate">{feature.description}</p>
                    </div>
                    {canAccess && (
                      <svg className="w-5 h-5 text-slate-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent activity */}
          {canViewRecentListings && (
            <section className="xl:col-span-2">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-semibold text-slate-800">{t('admin.recentActivity')}</h2>
                <Link
                  to="/moderation-queue"
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
                >
                  {t('admin.viewAll')} →
                </Link>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
                {listingsLoading ? (
                  <div className="divide-y divide-slate-100">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="p-5 flex items-center gap-4">
                        <Skeleton variant="text" width="70%" height={20} />
                        <Skeleton variant="text" width={56} height={20} className="ml-auto rounded-full" />
                      </div>
                    ))}
                  </div>
                ) : recentListings.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                      <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <p className="text-slate-500 text-sm">{t('common.noData')}</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentListings.map((listing) => (
                      <Link
                        key={listing.id}
                        to={`/listings/${listing.id}`}
                        className="flex items-center gap-4 p-5 hover:bg-slate-50/80 transition-colors group"
                      >
                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-50 transition-colors">
                          <svg className="w-5 h-5 text-slate-500 group-hover:text-indigo-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                            {listing.title || listing.id}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">{listing.status}</p>
                        </div>
                        <span className="flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                          {listing.status}
                        </span>
                        <svg className="w-5 h-5 text-slate-400 flex-shrink-0 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Primary actions */}
        <div className="mt-12 flex flex-wrap gap-4">
          <Button
            onClick={() => navigate('/statistics')}
            variant="primary"
            size="lg"
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            }
          >
            {t('admin.viewStatistics')}
          </Button>
          <Button
            onClick={() => navigate('/moderation-queue')}
            variant="secondary"
            size="lg"
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            }
          >
            {t('admin.browseListings')}
          </Button>
        </div>
      </div>
    </div>
  );
}
