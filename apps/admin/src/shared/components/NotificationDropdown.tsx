import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { Button } from './Button';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { XIcon, CheckIcon, ChevronDownIcon, ChevronUpIcon, ApproveIcon, RejectIcon, ViewIcon } from './icons';
import { resolveNotificationTarget } from '../utils/notificationLinks';

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category?: 'listing' | 'user' | 'system' | 'moderation' | 'transaction';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
  metadata?: {
    listingId?: string;
    ownerId?: string;
    ownerName?: string;
    ownerAvatar?: string;
    listingImage?: string;
    listingPrice?: number;
    listingLocation?: string;
    propertyType?: string;
    rooms?: number;
    area?: number;
    action?: string;
    priority?: 'low' | 'normal' | 'high' | 'urgent';
    userId?: string;
    userName?: string;
    userEmail?: string;
    transactionId?: string;
    amount?: number;
    [key: string]: any;
  };
}

interface NotificationDropdownProps {
  notifications: Notification[];
  unreadCount: number;
  totalCount?: number;
  loading?: boolean;
  error?: string | null;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClose: () => void;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loadingMore?: boolean;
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
  totalCount,
  loading = false,
  error = null,
  onMarkAsRead,
  onMarkAllAsRead,
  onClose,
  onRefresh,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
}: NotificationDropdownProps) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Use refs for scroll guard values so the handler callback stays stable
  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;
  const hasMoreRef = useRef(hasMore);
  hasMoreRef.current = hasMore;
  const loadingMoreRef = useRef(loadingMore);
  loadingMoreRef.current = loadingMore;
  const loadingRef = useRef(loading);
  loadingRef.current = loading;
  const scrollCooldownRef = useRef(false);

  // Cooldown after new items load to let the DOM settle before checking scroll again
  const prevLoadingMore = useRef(loadingMore);
  useEffect(() => {
    if (prevLoadingMore.current && !loadingMore) {
      scrollCooldownRef.current = true;
      const timer = setTimeout(() => { scrollCooldownRef.current = false; }, 500);
      return () => clearTimeout(timer);
    }
    prevLoadingMore.current = loadingMore;
  }, [loadingMore]);

  // Infinite scroll handler — stable callback with cooldown
  const handleScroll = useCallback(() => {
    if (scrollCooldownRef.current) return;
    const el = scrollContainerRef.current;
    if (!el || !onLoadMoreRef.current || !hasMoreRef.current || loadingMoreRef.current || loadingRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight - scrollTop - clientHeight < 100) {
      onLoadMoreRef.current();
    }
  }, []);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [expandedNotifications, setExpandedNotifications] = useState<Set<string>>(new Set());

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
    let filtered = notifications;
    if (filter === 'unread') {
      filtered = notifications.filter(n => !n.read);
    } else if (filter !== 'all') {
      filtered = notifications.filter(n => n.type === filter);
    }
    return filtered;
  }, [notifications, filter]);

  const groupedNotifications = useMemo((): GroupedNotifications => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    today.setHours(0, 0, 0, 0);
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
      date.setHours(0, 0, 0, 0);
      if (date.getTime() === today.getTime()) {
        groups.today.push(notification);
      } else if (date.getTime() === yesterday.getTime()) {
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
    const baseClasses = 'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors duration-300 shadow-sm';
    switch (type) {
      case 'success':
        return (
          <div className={`${baseClasses} bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/30`}>
            <CheckIcon className="w-5 h-5" />
          </div>
        );
      case 'warning':
        return (
          <div className={`${baseClasses} bg-gradient-to-br from-yellow-500 to-amber-600 text-white shadow-lg shadow-yellow-500/30`}>
            <span className="text-base">⚠</span>
          </div>
        );
      case 'error':
        return (
          <div className={`${baseClasses} bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg shadow-red-500/30`}>
            <span className="text-base">✕</span>
          </div>
        );
      default:
        return (
          <div className={`${baseClasses} bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30`}>
            <span className="text-base">ℹ</span>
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

  const handleNotificationClick = (notification: Notification, e?: React.MouseEvent) => {
    // Don't navigate if clicking on expand button or action buttons
    if (e) {
      const target = e.target as HTMLElement;
      if (target.closest('.expand-toggle') || target.closest('.action-buttons')) {
        return;
      }
    }

    if (!notification.read) {
      onMarkAsRead(notification.id);
    }

    const targetLink = resolveNotificationTarget(notification);
    if (targetLink) {
      onClose();
      navigate(targetLink);
    }
  };

  const handleCategoryClick = (notification: Notification, e: React.MouseEvent) => {
    e.stopPropagation();
    // When clicking on "Elan" category badge, go to listings page
    if (notification.category === 'listing') {
      onClose();
      navigate('/listings');
    } else if (notification.metadata?.userId) {
      onClose();
      navigate('/users');
    } else if (notification.metadata?.transactionId) {
      onClose();
      navigate('/transactions');
    }
  };

  const toggleNotificationExpand = (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNotifications(prev => {
      const newSet = new Set(prev);
      if (newSet.has(notificationId)) {
        newSet.delete(notificationId);
      } else {
        newSet.add(notificationId);
      }
      return newSet;
    });
  };

  const toggleGroupExpand = (groupKey: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(groupKey)) {
        newSet.delete(groupKey);
      } else {
        newSet.add(groupKey);
      }
      return newSet;
    });
  };

  const handleMarkAllAsRead = () => {
    setIsMarkingAll(true);
    try {
      onMarkAllAsRead();
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleSeeAll = (category: string, action?: string, metadataSource?: string) => {
    onClose();
    // System errors and backups have dedicated pages - navigate there for better filtering
    if (category === 'system' && metadataSource === 'error') {
      navigate('/system/errors');
      return;
    }
    if (category === 'system' && metadataSource === 'backup') {
      navigate('/system/backup');
      return;
    }
    navigate(`/notifications?category=${category}${action ? `&action=${action}` : ''}`);
  };

  const getTranslation = (key: string): string => t(key);

  const renderNotificationGroup = (title: string, notifications: Notification[]) => {
    if (notifications.length === 0) return null;

    // First group by module, then by category and action
    const moduleGroups: Map<string, Map<string, { notifications: Notification[]; label: string; category: string }>> = new Map();
    
    notifications.forEach(notification => {
      const category = notification.category || 'other';
      const action = notification.metadata?.action || 'default';
      
      // Determine module from metadata or infer from category/action
      let module = notification.metadata?.module || 'general';
      if (!notification.metadata?.module) {
        // Infer module from category/action
        if (category === 'listing') {
          module = 'listings';
        } else if (category === 'user') {
          module = 'users';
        } else if (category === 'system') {
          module = 'system';
        } else if (category === 'moderation') {
          module = 'moderation';
        } else if (category === 'transaction') {
          module = 'transactions';
        } else {
          module = 'general';
        }
      }
      
      // Get or create module group
      if (!moduleGroups.has(module)) {
        moduleGroups.set(module, new Map());
      }
      const moduleGroup = moduleGroups.get(module)!;
      
      // Determine group key and label within module
      let groupKey: string;
      let label: string;
      
      if (category === 'listing') {
        if (action === 'listing.created') {
          groupKey = 'listing_created';
          label = getTranslation('admin.notificationGroupListingCreated');
        } else if (action === 'listing.approved') {
          groupKey = 'listing_approved';
          label = getTranslation('admin.notificationGroupListingApproved');
        } else {
          groupKey = `listing_${action}`;
          label = getTranslation('admin.notificationGroupListing');
        }
      } else if (category === 'system' && notification.type === 'error') {
        groupKey = 'system_error';
        label = getTranslation('admin.notificationGroupSystemError');
      } else if (category === 'system') {
        groupKey = 'system_other';
        label = getTranslation('admin.notificationGroupSystem');
      } else if (category === 'user') {
        groupKey = 'user';
        label = getTranslation('admin.notificationGroupUser');
      } else if (category === 'moderation') {
        groupKey = 'moderation';
        label = getTranslation('admin.notificationGroupModeration');
      } else if (category === 'transaction') {
        groupKey = 'transaction';
        label = getTranslation('admin.notificationGroupTransaction');
      } else {
        groupKey = 'other';
        label = getTranslation('admin.notificationGroupOther');
      }
      
      const fullGroupKey = `${module}_${groupKey}`;
      if (!moduleGroup.has(fullGroupKey)) {
        moduleGroup.set(fullGroupKey, {
          notifications: [],
          label,
          category,
        });
      }
      moduleGroup.get(fullGroupKey)!.notifications.push(notification);
    });

    // Get module labels
    const getModuleLabel = (module: string): string => {
      const moduleLabels: Record<string, string> = {
        listings: getTranslation('admin.notificationCategoryListing'),
        users: getTranslation('admin.notificationCategoryUser'),
        system: getTranslation('admin.notificationCategorySystem'),
        moderation: getTranslation('admin.notificationCategoryModeration'),
        transactions: getTranslation('admin.notificationCategoryTransaction'),
        general: getTranslation('admin.notificationGroupOther'),
      };
      return moduleLabels[module] || module;
    };

    return (
      <div className="mb-5 last:mb-0">
        <div className="flex items-center gap-2 mb-3 px-4">
          <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
            {title}
          </h4>
          <div className="flex-1 h-px bg-gradient-to-r from-gray-200 via-gray-300 to-transparent"></div>
        </div>
        <div className="space-y-4">
          {Array.from(moduleGroups.entries()).map(([module, moduleGroup]) => (
            <div key={module} className="space-y-1">
              {/* Module Header */}
              <div className="px-4 mb-2">
                <h5 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  {getModuleLabel(module)}
                </h5>
              </div>
              {/* Groups within module */}
              {Array.from(moduleGroup.entries()).map(([groupKey, groupData]) => {
            const groupNotifications = groupData.notifications;
            const groupLabel = groupData.label;
            const groupCategory = groupData.category;
            const shouldGroup = groupNotifications.length > 1;
            const isExpanded = expandedGroups.has(groupKey); // groupKey is already fullGroupKey (module_groupKey)
            const firstNotification = groupNotifications[0];
            const unreadCount = groupNotifications.filter(n => !n.read).length;

            if (shouldGroup) {
              return (
                <div key={groupKey} className="px-4 mb-2">
                  {/* Group Header - Premium Design */}
                  <div
                    className={`
                      group relative px-4 py-3.5 rounded-2xl transition-[color,background-color,border-color,box-shadow] duration-300 cursor-pointer
                      ${unreadCount > 0
                        ? 'bg-gradient-to-r from-indigo-50 via-purple-50/50 to-pink-50/30 border border-indigo-200/60 shadow-md shadow-indigo-500/10'
                        : 'bg-white border border-gray-200/60 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-500/5'
                      }
                    `}
                    onClick={(e) => toggleGroupExpand(groupKey, e)}
                  >
                    <div className="flex gap-3 items-center">
                      <div className="flex-shrink-0">
                        {getNotificationIcon(firstNotification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-3 mb-1">
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                              <span>{groupNotifications.length} {groupLabel}</span>
                              {unreadCount > 0 && (
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-sm">
                                  {unreadCount}
                                </span>
                              )}
                            </h4>
                            {firstNotification.category === 'listing' && firstNotification.metadata?.listingLocation && (
                              <p className="text-xs text-gray-500 mt-1 line-clamp-1 flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                {firstNotification.metadata.listingLocation}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {isExpanded ? (
                              <ChevronUpIcon className="w-5 h-5 text-indigo-600 transition-transform duration-200" />
                            ) : (
                              <ChevronDownIcon className="w-5 h-5 text-gray-400 group-hover:text-indigo-600 transition-all duration-200" />
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                          <p className="text-xs text-gray-400 font-medium">
                            {formatTime(firstNotification.createdAt)}
                          </p>
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSeeAll(groupCategory, firstNotification.metadata?.action, firstNotification.metadata?.source);
                            }}
                            variant="ghost"
                            size="sm"
                            className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold gap-1 p-0 h-auto"
                            icon={(
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            )}
                            iconPosition="right"
                          >
                            {t('admin.seeAll')}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Grouped Notifications - Expanded - Premium Design */}
                  {isExpanded && (
                    <div className="ml-6 mt-3 space-y-2 border-l-2 border-indigo-200/60 pl-4">
                      {groupNotifications.map(notification => {
                        const isItemExpanded = expandedNotifications.has(notification.id);
                        return (
                          <div
                            key={notification.id}
                            className={`
                              group relative px-4 py-3 rounded-xl transition-[color,background-color,border-color,box-shadow,opacity] duration-300 cursor-pointer
                              ${!notification.read
                                ? 'bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-pink-50/30 border border-indigo-200/60 shadow-sm'
                                : 'bg-white border border-gray-200/60 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-500/5'
                              }
                              ${notification.read ? 'opacity-85' : ''}
                            `}
                            onClick={(e) => {
                              const target = e.target as HTMLElement;
                              if (!target.closest('.expand-toggle') && !target.closest('.action-buttons')) {
                                handleNotificationClick(notification, e);
                              }
                            }}
                          >
                            <div className="flex gap-3 items-start">
                              {/* Show listing image if available when expanded */}
                              {isItemExpanded && notification.metadata?.listingImage ? (
                                <div className="relative flex-shrink-0">
                                  <img
                                    src={notification.metadata.listingImage}
                                    alt={t('listings.title')}
                                    className="w-14 h-14 rounded-xl object-cover border-2 border-gray-200 shadow-sm"
                                  />
                                  {!notification.read && (
                                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-indigo-600 rounded-full border-2 border-white"></div>
                                  )}
                                </div>
                              ) : (
                                <div className="flex-shrink-0">
                                  {getNotificationIcon(notification.type)}
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                  <h4 className={`text-sm font-bold leading-tight ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                                    {notification.title}
                                  </h4>
                                  {!notification.read && (
                                    <div className="w-2 h-2 bg-indigo-600 rounded-full flex-shrink-0 mt-1.5"></div>
                                  )}
                                </div>
                                <p className={`text-xs text-gray-600 leading-relaxed ${isItemExpanded ? '' : 'line-clamp-2'} mt-0.5`}>
                                  {notification.message}
                                </p>
                                {notification.metadata?.listingPrice && (
                                  <p className="text-sm font-bold text-gray-900 mt-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                                    {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN', minimumFractionDigits: 0 }).format(notification.metadata.listingPrice)}
                                  </p>
                                )}
                                <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                                  <p className="text-xs text-gray-400 font-medium">{formatTime(notification.createdAt)}</p>
                                  <div className="flex items-center gap-1">
                                    <div className="expand-toggle" onClick={(e) => toggleNotificationExpand(notification.id, e)}>
                                      {isItemExpanded ? (
                                        <ChevronUpIcon className="w-4 h-4 text-indigo-600 cursor-pointer hover:text-indigo-700 transition-colors" />
                                      ) : (
                                        <ChevronDownIcon className="w-4 h-4 text-gray-400 cursor-pointer hover:text-indigo-600 transition-colors" />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                            {/* Expanded content for grouped notifications - Premium Details */}
                            {isItemExpanded && (
                              <div className="mt-3 pt-3 border-t border-gray-200/60">
                                {/* Show listing image and details */}
                                {notification.metadata?.listingId && (
                                  <div className="flex gap-3 mb-3 p-3 rounded-xl bg-gradient-to-br from-gray-50 to-white border border-gray-200/60">
                                    {notification.metadata.listingImage && (
                                      <img
                                        src={notification.metadata.listingImage}
                                        alt={t('listings.title')}
                                        className="w-20 h-20 rounded-xl object-cover border-2 border-gray-200 shadow-md flex-shrink-0"
                                        onError={(e) => {
                                          const target = e.target as HTMLImageElement;
                                          target.style.display = 'none';
                                        }}
                                        loading="lazy"
                                      />
                                    )}
                                    <div className="flex-1 min-w-0">
                                      {notification.metadata.listingPrice && (
                                        <p className="text-base font-bold text-gray-900 mb-1">
                                          {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN', minimumFractionDigits: 0 }).format(notification.metadata.listingPrice)}
                                        </p>
                                      )}
                                      {notification.metadata.listingLocation && (
                                        <p className="text-xs text-gray-600 mt-1 flex items-center gap-1.5">
                                          <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                          </svg>
                                          {notification.metadata.listingLocation}
                                        </p>
                                      )}
                                      <div className="flex gap-2 mt-2">
                                        {notification.metadata.rooms && (
                                          <span className="px-2 py-1 text-xs font-medium rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
                                            {notification.metadata.rooms} {t('common.rooms')}
                                          </span>
                                        )}
                                        {notification.metadata.area && (
                                          <span className="px-2 py-1 text-xs font-medium rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
                                            {notification.metadata.area} m²
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}
                                {/* Action buttons for listing.created notifications - Premium Design */}
                                {notification.metadata?.listingId && notification.metadata?.action === 'listing.created' && (
                                  <div className="action-buttons flex gap-2" onClick={(e) => e.stopPropagation()}>
                                    <Button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (notification.metadata?.listingId) {
                                          navigate(`/listings/${notification.metadata.listingId}?action=approve`);
                                          onClose();
                                        }
                                      }}
                                      variant="success"
                                      size="sm"
                                      className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 shadow-md shadow-green-500/30"
                                      icon={<ApproveIcon className="w-3.5 h-3.5" />}
                                    >
                                      {t('listings.approve')}
                                    </Button>
                                    <Button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (notification.metadata?.listingId) {
                                          navigate(`/listings/${notification.metadata.listingId}?action=reject`);
                                          onClose();
                                        }
                                      }}
                                      variant="secondary"
                                      size="sm"
                                      className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 hover:border-red-300 hover:text-red-600"
                                      icon={<RejectIcon className="w-3.5 h-3.5" />}
                                    >
                                      {t('listings.reject')}
                                    </Button>
                                    <Button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleNotificationClick(notification, e);
                                      }}
                                      variant="ghost"
                                      size="sm"
                                      className="px-3 py-2 text-xs font-semibold rounded-xl bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-50 hover:border-indigo-300"
                                      icon={<ViewIcon className="w-3.5 h-3.5" />}
                                    >
                                      {t('common.view')}
                                    </Button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            } else {
              // Single notification - Premium Design
              const notification = groupNotifications[0];
              return (
                    <div
                      key={notification.id}
                      className={`
                        group relative px-4 py-3.5 mx-4 rounded-2xl transition-[color,background-color,border-color,box-shadow,opacity] duration-300 cursor-pointer
                        ${!notification.read
                          ? 'bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-pink-50/30 border border-indigo-200/60 shadow-md shadow-indigo-500/10'
                          : 'bg-white border border-gray-200/60 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/5'
                        }
                        ${notification.read ? 'opacity-85' : ''}
                      `}
                      onClick={(e) => handleNotificationClick(notification, e)}
                    >
                      <div className="flex gap-3 items-start">
                        {/* Avatar or Icon */}
                        {notification.metadata?.ownerAvatar && expandedNotifications.has(notification.id) ? (
                          <div className="relative flex-shrink-0">
                            <img
                              src={notification.metadata.ownerAvatar}
                              alt={notification.metadata.ownerName || t('admin.user')}
                              className="w-12 h-12 rounded-xl object-cover border-2 border-gray-200 shadow-sm"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                              }}
                              loading="lazy"
                            />
                            {!notification.read && (
                              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-indigo-600 rounded-full border-2 border-white"></div>
                            )}
                          </div>
                        ) : (
                          <div className="flex-shrink-0">
                            {getNotificationIcon(notification.type)}
                          </div>
                        )}
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <div className="flex-1 min-w-0">
                              <h4 className={`text-sm font-bold leading-tight ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                                {notification.title}
                              </h4>
                              {expandedNotifications.has(notification.id) && notification.metadata?.ownerName && (
                                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                  {notification.metadata.ownerName}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {notification.metadata?.priority === 'urgent' && (
                                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-red-500 to-rose-600 text-white">!</span>
                              )}
                              {notification.metadata?.priority === 'high' && (
                                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-yellow-500 to-amber-600 text-white">!</span>
                              )}
                              {!notification.read && (
                                <div className="w-2.5 h-2.5 bg-indigo-600 rounded-full flex-shrink-0 shadow-sm shadow-indigo-500/50" />
                              )}
                            </div>
                          </div>
                          
                          <p className={`text-xs text-gray-600 leading-relaxed ${expandedNotifications.has(notification.id) ? '' : 'line-clamp-2'} mb-1.5`}>
                            {notification.message}
                          </p>
                          
                          <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-gray-100">
                            <p className="text-xs text-gray-400 font-medium">{formatTime(notification.createdAt)}</p>
                            <div className="flex items-center gap-2">
                              {notification.category && (
                                <Badge 
                                  variant="gray" 
                                  size="sm" 
                                  className="text-xs cursor-pointer hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition-all duration-200"
                                  onClick={(e: React.MouseEvent<HTMLSpanElement>) => handleCategoryClick(notification, e)}
                                >
                                  {notification.category === 'listing' ? t('admin.notificationCategoryListing') : 
                                   notification.category === 'user' ? t('admin.notificationCategoryUser') :
                                   notification.category === 'transaction' ? t('admin.notificationCategoryTransaction') :
                                   notification.category === 'system' ? t('admin.notificationCategorySystem') :
                                   notification.category === 'moderation' ? t('admin.notificationCategoryModeration') :
                                   t('common.unknown')}
                                </Badge>
                              )}
                              <Button
                                type="button"
                                className="expand-toggle p-0 h-auto"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => toggleNotificationExpand(notification.id, e)}
                                aria-label={expandedNotifications.has(notification.id) ? t('common.collapse') : t('common.expand')}
                                aria-expanded={expandedNotifications.has(notification.id)}
                                icon={expandedNotifications.has(notification.id) ? (
                                  <ChevronUpIcon className="w-4 h-4 text-indigo-600 hover:text-indigo-700 transition-colors" />
                                ) : (
                                  <ChevronDownIcon className="w-4 h-4 text-gray-400 hover:text-indigo-600 transition-colors" />
                                )}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* Expanded content - Premium Rich Metadata */}
                      {expandedNotifications.has(notification.id) && (
                        <div className="mt-3 pt-3 border-t border-gray-200/60">
                          {/* Listing metadata */}
                          {notification.metadata?.listingId && (
                            <div className="flex gap-3 mb-3 p-3 rounded-xl bg-gradient-to-br from-gray-50 to-white border border-gray-200/60">
                              {notification.metadata.listingImage && (
                                <img
                                  src={notification.metadata.listingImage}
                                  alt={t('listings.title')}
                                  className="w-20 h-20 rounded-xl object-cover border-2 border-gray-200 shadow-md flex-shrink-0"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                  }}
                                  loading="lazy"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                {notification.metadata.listingPrice && (
                                  <p className="text-base font-bold text-gray-900 mb-1 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                                    {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN', minimumFractionDigits: 0 }).format(notification.metadata.listingPrice)}
                                  </p>
                                )}
                                {notification.metadata.listingLocation && (
                                  <p className="text-xs text-gray-600 mt-1 flex items-center gap-1.5">
                                    <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    {notification.metadata.listingLocation}
                                  </p>
                                )}
                                <div className="flex gap-2 mt-2">
                                  {notification.metadata.rooms && (
                                    <span className="px-2 py-1 text-xs font-medium rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
                                      {notification.metadata.rooms} {t('common.rooms')}
                                    </span>
                                  )}
                                  {notification.metadata.area && (
                                    <span className="px-2 py-1 text-xs font-medium rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
                                      {notification.metadata.area} m²
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                          {/* User metadata */}
                          {notification.metadata?.userId && !notification.metadata?.listingId && (
                            <div className="text-xs text-gray-600 mb-1.5">
                              {notification.metadata.userName && (
                                <p>👤 {notification.metadata.userName}</p>
                              )}
                              {notification.metadata.userEmail && (
                                <p>📧 {notification.metadata.userEmail}</p>
                              )}
                            </div>
                          )}
                          {/* Transaction metadata */}
                          {notification.metadata?.transactionId && (
                            <div className="text-xs text-gray-600 mb-1.5">
                              {notification.metadata.amount && (
                                <p className="font-semibold">
                                  💰 {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN', minimumFractionDigits: 0 }).format(notification.metadata.amount)}
                                </p>
                              )}
                            </div>
                          )}
                          {/* Quick action buttons for listing notifications - Premium Design */}
                          {notification.metadata?.listingId && notification.metadata?.action === 'listing.created' && (
                            <div className="action-buttons flex gap-2 mt-2" onClick={(e) => e.stopPropagation()}>
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (notification.metadata?.listingId) {
                                    navigate(`/listings/${notification.metadata.listingId}?action=approve`);
                                    onClose();
                                  }
                                }}
                                variant="success"
                                size="sm"
                                className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 shadow-md shadow-green-500/30"
                                icon={<ApproveIcon className="w-3.5 h-3.5" />}
                              >
                                {t('listings.approve')}
                              </Button>
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (notification.metadata?.listingId) {
                                    navigate(`/listings/${notification.metadata.listingId}?action=reject`);
                                    onClose();
                                  }
                                }}
                                variant="secondary"
                                size="sm"
                                className="flex-1 px-3 py-2 text-xs font-semibold rounded-xl bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 hover:border-red-300 hover:text-red-600"
                                icon={<RejectIcon className="w-3.5 h-3.5" />}
                              >
                                {t('listings.reject')}
                              </Button>
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNotificationClick(notification, e);
                                }}
                                variant="ghost"
                                size="sm"
                                className="px-3 py-2 text-xs font-semibold rounded-xl bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-50 hover:border-indigo-300"
                                icon={<ViewIcon className="w-3.5 h-3.5" />}
                              >
                                {t('common.view')}
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
              );
            }
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const totalFiltered = totalCount ?? filteredNotifications.length;
  const unreadFiltered = unreadCount;

  const formatCount = (count: number): string => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return String(count);
  };


  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-full mt-3 w-[480px] bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/60 z-[9999] max-h-[720px] flex flex-col overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200"
      role="dialog"
      aria-label={t('admin.notifications')}
      aria-modal="true"
      style={{
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05)',
      }}
    >
      {/* Header - Premium Design */}
      <div className="relative flex items-center justify-between px-6 py-5 border-b border-gray-200/80 bg-gradient-to-br from-white via-indigo-50/30 to-purple-50/20">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 tracking-tight">{t('admin.notifications')}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {unreadCount > 0 && (
                <span className="text-indigo-600 font-semibold">{formatCount(unreadCount)} oxunmamış</span>
              )}
              {unreadCount > 0 && ' / '}
              <span>{formatCount(totalFiltered)} ümumi</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onRefresh && (
            <Button
              onClick={onRefresh}
              disabled={loading}
              variant="ghost"
              size="sm"
              className="p-2 h-auto rounded-xl text-gray-500 hover:text-indigo-600 hover:bg-indigo-50"
              aria-label={t('common.refresh')}
              icon={(
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              )}
            />
          )}
          {unreadCount > 0 && (
            <Button
              onClick={handleMarkAllAsRead}
              disabled={isMarkingAll}
              variant="primary"
              size="sm"
              className="px-3 py-1.5 text-xs font-medium rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white hover:from-indigo-600 hover:to-purple-700 shadow-md shadow-indigo-500/30"
            >
              {isMarkingAll ? t('common.loading') : t('admin.markAllAsRead')}
            </Button>
          )}
          <Button
            onClick={onClose}
            variant="ghost"
            size="sm"
            className="p-2 h-auto rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            aria-label={t('common.close')}
            icon={<XIcon className="w-5 h-5" />}
          />
        </div>
      </div>

      {/* Filters - Premium Chip Design */}
      <div className="px-4 py-3 border-b border-gray-200/60 bg-gradient-to-r from-gray-50/80 via-white to-gray-50/80">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
          <Button
            onClick={() => setFilter('all')}
            aria-label={t('common.all')}
            aria-pressed={filter === 'all'}
            variant="ghost"
            size="sm"
            className={`
              px-2.5 py-1.5 !text-[11px] font-semibold rounded-lg whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-200
              ${filter === 'all' 
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30 ' 
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200 hover:border-gray-300 '
              }
            `}
          >
            {t('common.all')} <span className="ml-1 opacity-80">({formatCount(totalFiltered)})</span>
          </Button>
          <Button
            onClick={() => setFilter('unread')}
            aria-label={t('admin.unread')}
            aria-pressed={filter === 'unread'}
            variant="ghost"
            size="sm"
            className={`
              px-2.5 py-1.5 !text-[11px] font-semibold rounded-lg whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-200
              ${filter === 'unread' 
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30 ' 
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200 hover:border-gray-300 '
              }
            `}
          >
            {t('admin.unread')} <span className="ml-1 opacity-80">({formatCount(unreadFiltered)})</span>
          </Button>
          <Button
            onClick={() => setFilter('success')}
            aria-label={t('common.success')}
            aria-pressed={filter === 'success'}
            variant="ghost"
            size="sm"
            className={`
              px-2.5 py-1.5 !text-[11px] font-semibold rounded-lg whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-200
              ${filter === 'success' 
                ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/30 ' 
                : 'bg-white text-gray-600 hover:bg-green-50 border border-gray-200 hover:border-green-200 '
              }
            `}
          >
            {t('common.success')}
          </Button>
          <Button
            onClick={() => setFilter('warning')}
            aria-label={t('common.warning')}
            aria-pressed={filter === 'warning'}
            variant="ghost"
            size="sm"
            className={`
              px-2.5 py-1.5 !text-[11px] font-semibold rounded-lg whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-200
              ${filter === 'warning' 
                ? 'bg-gradient-to-r from-yellow-500 to-amber-600 text-white shadow-lg shadow-yellow-500/30 ' 
                : 'bg-white text-gray-600 hover:bg-yellow-50 border border-gray-200 hover:border-yellow-200 '
              }
            `}
          >
            {t('common.warning')}
          </Button>
          <Button
            onClick={() => setFilter('error')}
            aria-label={t('common.error')}
            aria-pressed={filter === 'error'}
            variant="ghost"
            size="sm"
            className={`
              px-2.5 py-1.5 !text-[11px] font-semibold rounded-lg whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-200
              ${filter === 'error' 
                ? 'bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-lg shadow-red-500/30 ' 
                : 'bg-white text-gray-600 hover:bg-red-50 border border-gray-200 hover:border-red-200 '
              }
            `}
          >
            {t('common.error')}
          </Button>
        </div>
      </div>

      {/* Notifications List - Premium Scrollbar */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overscroll-contain py-4 scrollbar-thin scrollbar-thumb-indigo-300 scrollbar-track-transparent hover:scrollbar-thumb-indigo-400"
      >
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
          <div className="px-6 py-12">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">{t('admin.noNotifications')}</h3>
              <p className="text-sm text-gray-500">
                {filter === 'unread' 
                  ? t('admin.noUnreadNotifications')
                  : notifications.length === 0
                  ? t('admin.noNotificationsAvailable')
                  : t('admin.noNotificationsFiltered', { filter: filter === 'all' ? '' : filter + ' ' })}
              </p>
            </div>
          </div>
        ) : (
          <div className="px-2">
            {groupedNotifications.today.length > 0 && renderNotificationGroup(t('common.today'), groupedNotifications.today)}
            {groupedNotifications.yesterday.length > 0 && renderNotificationGroup(t('common.yesterday'), groupedNotifications.yesterday)}
            {groupedNotifications.thisWeek.length > 0 && renderNotificationGroup(t('common.thisWeek'), groupedNotifications.thisWeek)}
            {groupedNotifications.older.length > 0 && renderNotificationGroup(t('common.older'), groupedNotifications.older)}
            {groupedNotifications.today.length === 0 && 
             groupedNotifications.yesterday.length === 0 && 
             groupedNotifications.thisWeek.length === 0 && 
             groupedNotifications.older.length === 0 && (
              <EmptyState
                icon="🔔"
                title={t('admin.noNotificationsToDisplay')}
                description={t('admin.notificationsFilteredOrGrouped')}
              />
            )}
          </div>
        )}
        {/* Load more indicator — fixed height to prevent layout jumps */}
        {hasMore && (
          <div className="h-12 flex items-center justify-center">
            {loadingMore && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Yüklənir...
              </div>
            )}
          </div>
        )}
        {!hasMore && !loading && filteredNotifications.length > 0 && (
          <div className="p-3 text-center text-xs text-gray-400">
            Bütün bildirişlər yükləndi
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
