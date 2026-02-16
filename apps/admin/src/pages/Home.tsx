import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../shared/contexts/I18nContext';
import { useAuth } from '../shared/contexts/AuthContext';
import { useSidebarPendingCounts } from '../shared/hooks/useSidebarPendingCounts';
import { usePermissions } from '../shared/hooks/usePermissions';
import { getStatistics, Statistics } from '../lib/api';
import { getModerationQueue } from '../lib/api';
import { ListingResponse } from '@apartments/shared';
import { Card, Button, Skeleton } from '../shared/components';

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

  const featureIcons = [
    <path key="chart" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />,
    <path key="listings" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />,
    <path key="agencies" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />,
    <path key="users" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />,
  ];
  const features = [
    { path: '/statistics', title: t('admin.statistics'), description: t('admin.statisticsDescription'), permission: 'statistics.read' },
    { path: '/moderation-queue', title: t('listings.moderationQueue'), description: t('admin.moderationDescription'), permission: 'moderation_queue.read' },
    { path: '/agencies', title: t('agencies.title'), description: t('admin.agenciesDescription'), permission: 'agencies.read' },
    { path: '/users', title: t('admin.users'), description: t('admin.usersDescription'), permission: 'users.read' },
  ];

  const quickActions = [
    { path: '/moderation-queue', label: t('listings.moderationQueue'), count: pendingCounts.moderationQueue, borderClass: 'border-l-indigo-500', textClass: 'text-indigo-600' },
    { path: '/business-applications', label: t('admin.statisticsPage.businessApplications') || 'Business Applications', count: pendingCounts.businessApplications, borderClass: 'border-l-amber-500', textClass: 'text-amber-600' },
    { path: '/support-tickets', label: t('admin.supportTickets'), count: pendingCounts.supportTickets, borderClass: 'border-l-blue-500', textClass: 'text-blue-600' },
    { path: '/packages', label: t('admin.packages'), count: pendingCounts.packageSubscriptions, borderClass: 'border-l-purple-500', textClass: 'text-purple-600' },
  ];

  const statItems = [
    { label: t('admin.totalListings'), value: stats?.listings?.total, loading: statsLoading },
    { label: t('admin.activeUsers'), value: stats?.users?.total, loading: statsLoading },
    { label: t('admin.totalAgencies') || t('agencies.title'), value: stats?.agencies?.total, loading: statsLoading },
    { label: t('admin.totalResidentialComplexes'), value: stats?.residentialComplexes?.total, loading: statsLoading },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}></div>
        </div>
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>
        <div className="absolute right-0 top-0 bottom-0 w-1/2 hidden lg:block opacity-20">
          <svg viewBox="0 0 600 800" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
            <rect x="100" y="200" width="400" height="500" fill="white" opacity="0.3" rx="20"/>
            <rect x="120" y="250" width="80" height="100" fill="white" opacity="0.5" rx="5"/>
            <rect x="220" y="250" width="80" height="100" fill="white" opacity="0.5" rx="5"/>
            <rect x="320" y="250" width="80" height="100" fill="white" opacity="0.5" rx="5"/>
            <rect x="420" y="250" width="80" height="100" fill="white" opacity="0.5" rx="5"/>
            <polygon points="50,200 300,100 550,200" fill="white" opacity="0.4"/>
          </svg>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 lg:py-32">
          <div className="max-w-3xl">
            <p className="text-blue-100 text-lg mb-2">{t('admin.welcomeBack', { name: displayName })}</p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              {t('admin.title')}
            </h1>
            <p className="text-xl sm:text-2xl text-blue-100 mb-10 leading-relaxed">
              {t('admin.dashboard')}
            </p>
            <div className="flex flex-wrap gap-4">
              <Button
                onClick={() => navigate('/statistics')}
                variant="primary"
                size="lg"
                noDefaultVariant
                className="bg-white text-blue-600 hover:bg-blue-50 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 flex items-center gap-2 px-6 py-3"
              >
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span>{t('admin.viewStatistics')}</span>
              </Button>
              <Button
                onClick={() => navigate('/moderation-queue')}
                variant="ghost"
                size="lg"
                className="border-2 border-white text-white hover:bg-white/10 backdrop-blur-sm flex items-center gap-2 px-6 py-3"
              >
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <span>{t('admin.browseListings')}</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Action KPI Cards */}
      <section className="py-8 -mt-8 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('admin.pendingItems')}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link key={action.path} to={action.path} className="block">
                <Card
                  hover
                  className={`p-4 border-l-4 ${action.borderClass} hover:shadow-lg transition-all duration-200`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 truncate">{action.label}</span>
                    <span className={`text-2xl font-bold ${action.textClass}`}>{action.count}</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section - Clickable Cards */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              {t('admin.platformFeatures')}
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {t('admin.platformDescription')}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {features.map((feature, index) => {
              const canAccess = !feature.permission || hasPermission(feature.permission);
              const content = (
                <Card
                  key={index}
                  className={`p-6 lg:p-8 transition-all duration-300 border border-gray-100 bg-white ${canAccess ? 'hover:shadow-2xl hover:-translate-y-2 cursor-pointer' : 'opacity-60'}`}
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {featureIcons[index]}
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3 leading-tight">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                </Card>
              );
              return canAccess ? (
                <Link key={index} to={feature.path} className="block">
                  {content}
                </Link>
              ) : (
                <div key={index}>{content}</div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stats Section - Real Data */}
      <section className="py-16 sm:py-20 bg-gradient-to-r from-blue-600 to-indigo-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M20 20.5V18H0v-2h20v-2H0v-2h20v-2H0V8h20V6H0V4h20V2H0V0h22v20H0v-2h2z'/%3E%3C/g%3E%3C/svg%3E")`,
          }}></div>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
            {statItems.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-4 opacity-90">
                  <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                {stat.loading ? (
                  <Skeleton variant="text" width={80} height={48} className="mx-auto mb-3 bg-white/30" />
                ) : (
                  <div className="text-4xl sm:text-5xl font-bold mb-3">{stat.value?.toLocaleString() ?? '—'}</div>
                )}
                <div className="text-blue-100 text-base sm:text-lg font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Activity */}
      {canViewRecentListings && (
        <section className="py-16 sm:py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-gray-900">{t('admin.recentActivity')}</h2>
              <Link
                to="/moderation-queue"
                className="text-indigo-600 hover:text-indigo-700 font-medium text-sm flex items-center gap-1"
              >
                {t('admin.viewAll')}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">{t('admin.recentListings')}</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {listingsLoading ? (
                  [1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="p-4 flex items-center gap-4">
                      <Skeleton variant="text" width="100%" height={24} />
                      <Skeleton variant="text" width={60} height={20} />
                    </div>
                  ))
                ) : recentListings.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">{t('common.noData')}</div>
                ) : (
                  recentListings.map((listing) => (
                    <Link
                      key={listing.id}
                      to={`/listings/${listing.id}`}
                      className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                    >
                      <p className="font-medium text-gray-900 truncate flex-1">{listing.title || listing.id}</p>
                      <span className="text-sm text-gray-500 ml-2">{listing.status}</span>
                      <svg className="w-5 h-5 text-gray-400 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  ))
                )}
              </div>
            </Card>
          </div>
        </section>
      )}
    </div>
  );
}
