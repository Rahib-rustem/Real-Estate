import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { Button } from './Button';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { XIcon, CheckIcon, FilterIcon } from './icons';

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category?: 'listing' | 'user' | 'system' | 'moderation' | 'transaction';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
  metadata?: Record<string, any>;
}

interface NotificationDropdownProps {
  notifications: Notification[];
  unreadCount: number;
  loading?: boolean;
  error?: string | null;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClose: () => void;
  onRefresh?: () => void;
}

type FilterType = 'all' | 'unread' | Notification['type'];

interface GroupedNotifications {
  today: Notification[];
  yesterday: Notification[];
  thisWeek: Notification[];
  older: Notification[];
}

export function NotificationDropdown({
  notifications,
  unreadCount,
  loading = false,
  error = null,
  onMarkAsRead,
  onMarkAllAsRead,
  onClose,
  onRefresh,
}: NotificationDropdownProps) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const filteredNotifications = useMemo(() => {
    if (filter === 'all') return notifications;
    if (filter === 'unread') return notifications.filter(n => !n.read);
    return notifications.filter(n => n.type === filter);
  }, [notifications, filter]);

  const groupedNotifications = useMemo((): GroupedNotifications => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const thisWeek = new Date(today);
    thisWeek.setDate(thisWeek.getDate() - 7);

    const groups: GroupedNotifications = {
      today: [],
      yesterday: [],
      thisWeek: [],
      older: [],
    };

    filteredNotifications.forEach(notification => {
      const date = new Date(notification.createdAt);
      if (date >= today) {
        groups.today.push(notification);
      } else if (date >= yesterday) {
        groups.yesterday.push(notification);
      } else if (date >= thisWeek) {
        groups.thisWeek.push(notification);
      } else {
        groups.older.push(notification);
      }
    });

    return groups;
  }, [filteredNotifications]);

  const getNotificationIcon = (type: Notification['type']) => {
    const baseClasses = 'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200';
    switch (type) {
      case 'success':
        return (
          <div className={`${baseClasses} bg-gradient-to-br from-green-50 to-green-100 border border-green-200`}>
            <CheckIcon className="w-5 h-5 text-green-600" />
          </div>
        );
      case 'warning':
        return (
          <div className={`${baseClasses} bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200`}>
            <span className="text-yellow-600 text-xl font-bold">⚠</span>
          </div>
        );
      case 'error':
        return (
          <div className={`${baseClasses} bg-gradient-to-br from-red-50 to-red-100 border border-red-200`}>
            <XIcon className="w-5 h-5 text-red-600" />
          </div>
        );
      default:
        return (
          <div className={`${baseClasses} bg-gradient-to-br from-indigo-50 to-indigo-100 border border-indigo-200`}>
            <span className="text-indigo-600 text-lg font-semibold">ℹ</span>
          </div>
        );
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return t('common.justNow');
    if (diffMins < 60) return t('common.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('common.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('common.daysAgo', { count: diffDays });
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      onMarkAsRead(notification.id);
    }
    if (notification.link) {
      onClose();
      navigate(notification.link);
    }
  };

  const handleMarkAllAsRead = async () => {
    setIsMarkingAll(true);
    try {
      await onMarkAllAsRead();
    } finally {
      setIsMarkingAll(false);
    }
  };

  const renderNotificationGroup = (title: string, notifications: Notification[]) => {
    if (notifications.length === 0) return null;

    return (
      <div className="mb-6 last:mb-0">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-4">
          {title}
        </h4>
        <div className="space-y-1">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`
                group relative px-4 py-3 mx-2 rounded-lg transition-all duration-200 cursor-pointer
                ${!notification.read 
                  ? 'bg-gradient-to-r from-indigo-50/80 to-purple-50/80 border-l-3 border-indigo-500 shadow-sm' 
                  : 'hover:bg-gray-50 border-l-3 border-transparent'
                }
                ${notification.read ? 'opacity-90' : ''}
              `}
              onClick={() => handleNotificationClick(notification)}
              onMouseEnter={(e) => {
                if (notification.read) {
                  e.currentTarget.classList.add('bg-gray-50');
                }
              }}
              onMouseLeave={(e) => {
                if (notification.read) {
                  e.currentTarget.classList.remove('bg-gray-50');
                }
              }}
            >
              <div className="flex gap-3 items-start">
                {getNotificationIcon(notification.type)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className={`text-sm font-semibold leading-tight ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                      {notification.title}
                    </h4>
                    {!notification.read && (
                      <div className="w-2 h-2 bg-indigo-600 rounded-full flex-shrink-0 mt-1.5 animate-pulse" />
                    )}
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed line-clamp-2 mb-2">
                    {notification.message}
                  </p>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-400 font-medium">{formatTime(notification.createdAt)}</p>
                    {notification.category && (() => {
                      // Map category to translation key
                      const categoryMap: Record<string, string> = {
                        listing: 'admin.notificationCategoryListing',
                        user: 'admin.notificationCategoryUser',
                        system: 'admin.notificationCategorySystem',
                        moderation: 'admin.notificationCategoryModeration',
                        transaction: 'admin.notificationCategoryTransaction',
                      };
                      const translationKey = categoryMap[notification.category] || `admin.notificationCategory${notification.category.charAt(0).toUpperCase() + notification.category.slice(1)}`;
                      const translated = t(translationKey);
                      return (
                        <Badge variant="gray" size="sm" className="text-xs">
                          {translated}
                        </Badge>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const totalFiltered = filteredNotifications.length;
  const unreadFiltered = filteredNotifications.filter(n => !n.read).length;

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-full mt-2 w-[420px] bg-white rounded-2xl shadow-2xl border border-gray-200/80 backdrop-blur-sm z-50 max-h-[680px] flex flex-col overflow-hidden animate-fade-in"
      role="dialog"
      aria-label={t('admin.notifications')}
      aria-modal="true"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-gray-900">{t('admin.notifications')}</h3>
          {unreadCount > 0 && (
            <Badge variant="error" size="sm" className="animate-pulse">
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
          {/* WebSocket connection indicator - can be passed as prop if needed */}
        </div>
        <div className="flex items-center gap-1">
          {onRefresh && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={loading}
              className="p-1.5"
              aria-label={t('common.refresh')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </Button>
          )}
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllAsRead}
              disabled={isMarkingAll}
              isLoading={isMarkingAll}
              className="text-xs px-2"
            >
              {t('admin.markAllAsRead')}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={<XIcon className="w-4 h-4" />}
            onClick={onClose}
            className="p-1.5"
            aria-label={t('common.close')}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 py-2 border-b border-gray-100 bg-gray-50/50">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => setFilter('all')}
            className={`
              px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-all duration-200
              ${filter === 'all' 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }
            `}
          >
            {t('common.all')} ({totalFiltered})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`
              px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-all duration-200
              ${filter === 'unread' 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }
            `}
          >
            {t('admin.unread')} ({unreadFiltered})
          </button>
          <button
            onClick={() => setFilter('success')}
            className={`
              px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-all duration-200
              ${filter === 'success' 
                ? 'bg-green-600 text-white shadow-sm' 
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }
            `}
          >
            {t('common.success')}
          </button>
          <button
            onClick={() => setFilter('warning')}
            className={`
              px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-all duration-200
              ${filter === 'warning' 
                ? 'bg-yellow-600 text-white shadow-sm' 
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }
            `}
          >
            {t('common.warning')}
          </button>
          <button
            onClick={() => setFilter('error')}
            className={`
              px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-all duration-200
              ${filter === 'error' 
                ? 'bg-red-600 text-white shadow-sm' 
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }
            `}
          >
            {t('common.error')}
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto py-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
        {loading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} variant="text" width="100%" height={80} />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <div className="text-red-500 text-4xl mb-2">⚠</div>
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            {onRefresh && (
              <Button variant="ghost" size="sm" onClick={onRefresh}>
                {t('common.retry')}
              </Button>
            )}
          </div>
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            icon="🔔"
            title={t('admin.noNotifications')}
            description={
              filter === 'unread' 
                ? t('admin.noUnreadNotifications')
                : t('admin.noNotificationsDescription')
            }
          />
        ) : (
          <div className="px-2">
            {renderNotificationGroup(t('common.today'), groupedNotifications.today)}
            {renderNotificationGroup(t('common.yesterday'), groupedNotifications.yesterday)}
            {renderNotificationGroup(t('common.thisWeek'), groupedNotifications.thisWeek)}
            {renderNotificationGroup(t('common.older'), groupedNotifications.older)}
          </div>
        )}
      </div>

      {/* Footer */}
      {filteredNotifications.length > 0 && (
        <div className="p-3 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-white">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-sm font-medium"
            onClick={() => {
              onClose();
              navigate('/notifications');
            }}
          >
            {t('admin.viewAllNotifications')}
          </Button>
        </div>
      )}
    </div>
  );
}
