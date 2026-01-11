import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '../lib/api';
import { useI18n } from '../contexts/I18nContext';
import { useToast } from '../contexts/ToastContext';
import { PageHeader, Button, Badge, Card, Skeleton, EmptyState, type Notification } from '../components';
import { NotificationDropdown } from '../components/NotificationDropdown';
import { CheckIcon, FilterIcon } from '../components/icons';

export function AllNotifications() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread' | Notification['type']>('all');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  useEffect(() => {
    // Get filters from URL params
    const category = searchParams.get('category');
    const action = searchParams.get('action');
    if (category) setCategoryFilter(category);
    if (action) setActionFilter(action);
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getNotifications({ limit: 1000 }); // Get all notifications
      setNotifications(response.notifications || []);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (err: any) {
      showToast(err.response?.data?.message || t('errors.generic'), 'error');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setIsMarkingAll(true);
      await markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      showToast(t('admin.allNotificationsMarkedAsRead'), 'success');
    } catch (err: any) {
      showToast(err.response?.data?.message || t('errors.generic'), 'error');
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    handleMarkAsRead(notification.id);
    
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const filteredNotifications = useMemo(() => {
    let filtered = notifications;
    
    // Apply type filter
    if (filter === 'unread') {
      filtered = filtered.filter(n => !n.read);
    } else if (filter !== 'all') {
      filtered = filtered.filter(n => n.type === filter);
    }
    
    // Apply category filter
    if (categoryFilter) {
      filtered = filtered.filter(n => n.category === categoryFilter);
    }
    
    // Apply action filter
    if (actionFilter) {
      filtered = filtered.filter(n => n.metadata?.action === actionFilter);
    }
    
    return filtered;
  }, [notifications, filter, categoryFilter, actionFilter]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return t('common.justNow');
    if (diffMins < 60) return `${diffMins} ${t('common.minutesAgo')}`;
    if (diffHours < 24) return `${diffHours} ${t('common.hoursAgo')}`;
    if (diffDays < 7) return `${diffDays} ${t('common.daysAgo')}`;
    return date.toLocaleDateString();
  };

  const getNotificationIcon = (type: Notification['type'], category?: Notification['category']) => {
    const baseClasses = 'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0';
    switch (type) {
      case 'success':
        return (
          <div className={`${baseClasses} bg-green-100 text-green-600`}>
            <CheckIcon className="w-5 h-5" />
          </div>
        );
      case 'warning':
        return (
          <div className={`${baseClasses} bg-yellow-100 text-yellow-600`}>
            <span className="text-xl">⚠</span>
          </div>
        );
      case 'error':
        return (
          <div className={`${baseClasses} bg-red-100 text-red-600`}>
            <span className="text-xl">✕</span>
          </div>
        );
      default:
        return (
          <div className={`${baseClasses} bg-blue-100 text-blue-600`}>
            <span className="text-xl">ℹ</span>
          </div>
        );
    }
  };

  const getFilterLabel = () => {
    if (categoryFilter && actionFilter) {
      return `${categoryFilter} - ${actionFilter}`;
    }
    if (categoryFilter) {
      return categoryFilter;
    }
    if (actionFilter) {
      return actionFilter;
    }
    return null;
  };

  const clearFilters = () => {
    setCategoryFilter(null);
    setActionFilter(null);
    setSearchParams({});
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <PageHeader title={t('admin.allNotifications')} />
          {getFilterLabel() && (
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="info" size="sm">
                {t('admin.filteredBy', { defaultValue: 'Filtered by' })}: {getFilterLabel()}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-xs"
              >
                {t('common.clear', { defaultValue: 'Clear' })}
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleMarkAllAsRead}
              disabled={isMarkingAll}
              isLoading={isMarkingAll}
            >
              {t('admin.markAllAsRead')}
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={loadNotifications}>
            {t('common.refresh')}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="p-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t('common.all')} ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap ${
                filter === 'unread'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t('admin.unread')} ({unreadCount})
            </button>
            <button
              onClick={() => setFilter('info')}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap ${
                filter === 'info'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t('common.info')}
            </button>
            <button
              onClick={() => setFilter('success')}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap ${
                filter === 'success'
                  ? 'bg-green-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t('common.success')}
            </button>
            <button
              onClick={() => setFilter('warning')}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap ${
                filter === 'warning'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t('common.warning')}
            </button>
            <button
              onClick={() => setFilter('error')}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap ${
                filter === 'error'
                  ? 'bg-red-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {t('common.error')}
            </button>
          </div>
        </div>
      </Card>

      {/* Notifications List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i}>
              <div className="p-4">
                <Skeleton variant="text" width="100%" height={80} />
              </div>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card>
          <div className="p-8 text-center">
            <div className="text-red-500 text-4xl mb-2">⚠</div>
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            <Button variant="secondary" size="sm" onClick={loadNotifications}>
              {t('common.retry')}
            </Button>
          </div>
        </Card>
      ) : filteredNotifications.length === 0 ? (
        <Card>
          <div className="p-8">
            <EmptyState
              icon="🔔"
              title={t('admin.noNotifications')}
              description={
                filter === 'unread'
                  ? t('admin.noUnreadNotifications')
                  : t('admin.noNotificationsDescription')
              }
            />
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification) => (
            <Card
              key={notification.id}
              className={`cursor-pointer transition-all hover:shadow-md ${
                !notification.read ? 'border-l-4 border-indigo-500' : ''
              }`}
              onClick={() => handleNotificationClick(notification)}
            >
              <div className="p-4">
                <div className="flex gap-4 items-start">
                  {getNotificationIcon(notification.type, notification.category)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className={`text-base font-semibold ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                        {notification.title}
                      </h4>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-indigo-600 rounded-full flex-shrink-0 mt-2" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{notification.message}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>{formatTime(notification.createdAt)}</span>
                      {notification.category && (
                        <Badge variant="gray" size="sm">
                          {notification.category === 'listing' && t('admin.notificationCategoryListing')}
                          {notification.category === 'user' && t('admin.notificationCategoryUser')}
                          {notification.category === 'system' && t('admin.notificationCategorySystem')}
                          {notification.category === 'moderation' && t('admin.notificationCategoryModeration')}
                          {notification.category === 'transaction' && t('admin.notificationCategoryTransaction')}
                          {!['listing', 'user', 'system', 'moderation', 'transaction'].includes(notification.category) && notification.category}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

