import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { Button } from './Button';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { XIcon, CheckIcon, FilterIcon, ChevronDownIcon, ChevronUpIcon, ApproveIcon, RejectIcon, ViewIcon } from './icons';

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

interface NotificationGroup {
  key: string;
  notifications: Notification[];
  count: number;
  isExpanded: boolean;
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
    // Debug log
    console.log('🔔 [NotificationDropdown] Filtered notifications:', {
      total: notifications.length,
      filtered: filtered.length,
      filter,
      notifications: filtered.slice(0, 3).map(n => ({ id: n.id, title: n.title, read: n.read }))
    });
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

  const getNotificationIcon = (type: Notification['type'], category?: Notification['category']) => {
    const baseClasses = 'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200';
    switch (type) {
      case 'success':
        return (
          <div className={`${baseClasses} bg-green-100 text-green-600`}>
            <CheckIcon className="w-4 h-4" />
          </div>
        );
      case 'warning':
        return (
          <div className={`${baseClasses} bg-yellow-100 text-yellow-600`}>
            <span className="text-sm">⚠</span>
          </div>
        );
      case 'error':
        return (
          <div className={`${baseClasses} bg-red-100 text-red-600`}>
            <span className="text-sm">✕</span>
          </div>
        );
      default:
        return (
          <div className={`${baseClasses} bg-blue-100 text-blue-600`}>
            <span className="text-sm">ℹ</span>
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
    
    // Handle navigation based on notification type
    if (notification.metadata?.listingId) {
      // For listing notifications, navigate to listing detail page
      onClose();
      navigate(`/listings/${notification.metadata.listingId}`);
    } else if (notification.link) {
      onClose();
      navigate(notification.link);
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
      navigate(`/users/${notification.metadata.userId}`);
    } else if (notification.metadata?.transactionId) {
      onClose();
      navigate(`/transactions`);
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

    // Group similar notifications (e.g., multiple new listings from same owner)
    const groups: Map<string, Notification[]> = new Map();
    notifications.forEach(notification => {
      let groupKey = `${notification.category || 'other'}_${notification.metadata?.action || 'default'}`;
      if (notification.metadata?.ownerId) {
        groupKey += `_${notification.metadata.ownerId}`;
      } else if (notification.metadata?.userId) {
        groupKey += `_${notification.metadata.userId}`;
      }
      
      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }
      groups.get(groupKey)!.push(notification);
    });

    return (
      <div className="mb-4 last:mb-0">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-4">
          {title}
        </h4>
        <div className="space-y-1">
          {Array.from(groups.entries()).map(([groupKey, groupNotifications]) => {
            const isGrouped = groupNotifications.length > 1 && groupNotifications[0].metadata?.action === 'listing.created';
            const isExpanded = expandedGroups.has(groupKey);
            const firstNotification = groupNotifications[0];

            if (isGrouped) {
              return (
                <div key={groupKey} className="px-2">
                  {/* Group Header - Compact */}
                  <div
                    className={`
                      group relative px-3 py-2 mx-2 rounded-lg transition-all duration-200 cursor-pointer
                      ${groupNotifications.some(n => !n.read)
                        ? 'bg-gradient-to-r from-indigo-50/80 to-purple-50/80 border-l-2 border-indigo-500 shadow-sm' 
                        : 'hover:bg-gray-50 border-l-2 border-transparent'
                      }
                    `}
                    onClick={(e) => toggleGroupExpand(groupKey, e)}
                  >
                    <div className="flex gap-2 items-center">
                      {firstNotification.metadata?.ownerAvatar ? (
                        <img
                          src={firstNotification.metadata.ownerAvatar}
                          alt={firstNotification.metadata.ownerName || 'User'}
                          className="w-8 h-8 rounded-full object-cover border border-gray-200 flex-shrink-0"
                        />
                      ) : (
                        getNotificationIcon(firstNotification.type, firstNotification.category)
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-xs font-semibold text-gray-900">
                              {groupNotifications.length} yeni elan
                            </h4>
                            {firstNotification.metadata?.ownerName && (
                              <p className="text-xs text-gray-500">
                                {firstNotification.metadata.ownerName}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            {groupNotifications.some(n => !n.read) && (
                              <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
                            )}
                            {isExpanded ? (
                              <ChevronUpIcon className="w-3 h-3 text-gray-400" />
                            ) : (
                              <ChevronDownIcon className="w-3 h-3 text-gray-400" />
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatTime(firstNotification.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Grouped Notifications - Expanded */}
                  {isExpanded && (
                    <div className="ml-4 mt-1 space-y-1 border-l-2 border-gray-200 pl-2">
                      {groupNotifications.map(notification => {
                        const isItemExpanded = expandedNotifications.has(notification.id);
                        return (
                          <div
                            key={notification.id}
                            className={`
                              group relative px-3 py-2 mx-2 rounded-lg transition-all duration-200 cursor-pointer
                              ${!notification.read 
                                ? 'bg-gradient-to-r from-indigo-50/80 to-purple-50/80 border-l-2 border-indigo-500 shadow-sm' 
                                : 'hover:bg-gray-50 border-l-2 border-transparent'
                              }
                              ${notification.read ? 'opacity-90' : ''}
                            `}
                            onClick={(e) => handleNotificationClick(notification, e)}
                          >
                            <div className="flex gap-2 items-start">
                              {getNotificationIcon(notification.type, notification.category)}
                              <div className="flex-1 min-w-0">
                                <h4 className={`text-xs font-semibold leading-tight ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                                  {notification.title}
                                </h4>
                                <p className={`text-xs text-gray-600 ${isItemExpanded ? '' : 'line-clamp-1'} mt-0.5`}>
                                  {notification.message}
                                </p>
                                {notification.metadata?.listingPrice && (
                                  <p className="text-xs font-semibold text-gray-900 mt-0.5">
                                    {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN', minimumFractionDigits: 0 }).format(notification.metadata.listingPrice)}
                                  </p>
                                )}
                                <div className="flex items-center justify-between mt-1">
                                  <p className="text-xs text-gray-400">{formatTime(notification.createdAt)}</p>
                                  <div className="flex items-center gap-1">
                                    {notification.category && (
                                      <Badge 
                                        variant="gray" 
                                        size="sm" 
                                        className="text-xs cursor-pointer hover:bg-gray-200"
                                        onClick={(e) => handleCategoryClick(notification, e)}
                                      >
                                        {notification.category === 'listing' ? 'Elan' : notification.category}
                                      </Badge>
                                    )}
                                    <div className="expand-toggle" onClick={(e) => toggleNotificationExpand(notification.id, e)}>
                                      {isItemExpanded ? (
                                        <ChevronUpIcon className="w-3 h-3 text-gray-400 cursor-pointer hover:text-gray-600" />
                                      ) : (
                                        <ChevronDownIcon className="w-3 h-3 text-gray-400 cursor-pointer hover:text-gray-600" />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                            {/* Expanded content for grouped notifications */}
                            {isItemExpanded && (
                              <div className="mt-2 pt-2 border-t border-gray-100">
                                {notification.metadata?.listingId && notification.metadata?.action === 'listing.created' && (
                                  <div className="action-buttons flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                                    <Button
                                      size="sm"
                                      variant="success"
                                      icon={<ApproveIcon className="w-3 h-3" />}
                                      className="text-xs px-2 py-0.5 h-6"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (notification.metadata?.listingId) {
                                          navigate(`/listings/${notification.metadata.listingId}?action=approve`);
                                          onClose();
                                        }
                                      }}
                                    >
                                      {t('listings.approve')}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      icon={<RejectIcon className="w-3 h-3" />}
                                      className="text-xs px-2 py-0.5 h-6"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (notification.metadata?.listingId) {
                                          navigate(`/listings/${notification.metadata.listingId}?action=reject`);
                                          onClose();
                                        }
                                      }}
                                    >
                                      {t('listings.reject')}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      icon={<ViewIcon className="w-3 h-3" />}
                                      className="text-xs px-2 py-0.5 h-6"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleNotificationClick(notification, e);
                                      }}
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
              // Single notification - render normally
              return (
                <>
                  {groupNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`
                        group relative px-3 py-2 mx-2 rounded-lg transition-all duration-200 cursor-pointer
                        ${!notification.read 
                          ? 'bg-gradient-to-r from-indigo-50/80 to-purple-50/80 border-l-2 border-indigo-500 shadow-sm' 
                          : 'hover:bg-gray-50 border-l-2 border-transparent'
                        }
                        ${notification.read ? 'opacity-90' : ''}
                      `}
                      onClick={(e) => handleNotificationClick(notification, e)}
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
                        {/* Avatar or Icon */}
                        {notification.metadata?.ownerAvatar && expandedNotifications.has(notification.id) ? (
                          <img
                            src={notification.metadata.ownerAvatar}
                            alt={notification.metadata.ownerName || 'User'}
                            className="w-8 h-8 rounded-full object-cover border border-gray-200 flex-shrink-0"
                          />
                        ) : (
                          getNotificationIcon(notification.type, notification.category)
                        )}
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-0.5">
                            <div className="flex-1 min-w-0">
                              <h4 className={`text-xs font-semibold leading-tight ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                                {notification.title}
                              </h4>
                              {expandedNotifications.has(notification.id) && notification.metadata?.ownerName && (
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {notification.metadata.ownerName}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              {notification.metadata?.priority === 'urgent' && (
                                <Badge variant="error" size="sm" className="text-xs">!</Badge>
                              )}
                              {notification.metadata?.priority === 'high' && (
                                <Badge variant="warning" size="sm" className="text-xs">!</Badge>
                              )}
                              {!notification.read && (
                                <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full flex-shrink-0" />
                              )}
                            </div>
                          </div>
                          
                          <p className={`text-xs text-gray-600 leading-relaxed ${expandedNotifications.has(notification.id) ? '' : 'line-clamp-1'} mb-1`}>
                            {notification.message}
                          </p>
                          
                          <div className="flex items-center justify-between mt-2">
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
                              const categoryLabel = notification.category === 'listing' ? 'Elan' : 
                                                   notification.category === 'user' ? 'Istifadəçi' :
                                                   notification.category === 'transaction' ? 'Ödəniş' :
                                                   notification.category === 'system' ? 'Sistem' : translated;
                              return (
                                <Badge 
                                  variant="gray" 
                                  size="sm" 
                                  className="text-xs cursor-pointer hover:bg-gray-200"
                                  onClick={(e) => handleCategoryClick(notification, e)}
                                >
                                  {categoryLabel}
                                </Badge>
                              );
                            })()}
                            <div className="expand-toggle" onClick={(e) => toggleNotificationExpand(notification.id, e)}>
                              {expandedNotifications.has(notification.id) ? (
                                <ChevronUpIcon className="w-3 h-3 text-gray-400 cursor-pointer hover:text-gray-600" />
                              ) : (
                                <ChevronDownIcon className="w-3 h-3 text-gray-400 cursor-pointer hover:text-gray-600" />
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* Expanded content - show rich metadata for all categories */}
                      {expandedNotifications.has(notification.id) && (
                        <div className="mt-2 pt-2 border-t border-gray-100">
                          {/* Listing metadata */}
                          {notification.metadata?.listingId && (
                            <div className="flex gap-2 mb-2">
                              {notification.metadata.listingImage && (
                                <img
                                  src={notification.metadata.listingImage}
                                  alt="Listing"
                                  className="w-12 h-12 rounded object-cover border border-gray-200 flex-shrink-0"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                {notification.metadata.listingPrice && (
                                  <p className="text-xs font-semibold text-gray-900">
                                    {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN', minimumFractionDigits: 0 }).format(notification.metadata.listingPrice)}
                                  </p>
                                )}
                                {notification.metadata.listingLocation && (
                                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                                    📍 {notification.metadata.listingLocation}
                                  </p>
                                )}
                                <div className="flex gap-1.5 mt-0.5">
                                  {notification.metadata.rooms && (
                                    <span className="text-xs text-gray-500">{notification.metadata.rooms} otaq</span>
                                  )}
                                  {notification.metadata.area && (
                                    <span className="text-xs text-gray-500">{notification.metadata.area} m²</span>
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
                          {/* Quick action buttons for listing notifications */}
                          {notification.metadata?.listingId && notification.metadata?.action === 'listing.created' && (
                            <div className="action-buttons flex gap-1.5 mt-1.5" onClick={(e) => e.stopPropagation()}>
                              <Button
                                size="sm"
                                variant="success"
                                icon={<ApproveIcon className="w-3 h-3" />}
                                className="text-xs px-2 py-0.5 h-6"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (notification.metadata?.listingId) {
                                    navigate(`/listings/${notification.metadata.listingId}?action=approve`);
                                    onClose();
                                  }
                                }}
                              >
                                {t('listings.approve')}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                icon={<RejectIcon className="w-3 h-3" />}
                                className="text-xs px-2 py-0.5 h-6"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (notification.metadata?.listingId) {
                                    navigate(`/listings/${notification.metadata.listingId}?action=reject`);
                                    onClose();
                                  }
                                }}
                              >
                                {t('listings.reject')}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                icon={<ViewIcon className="w-3 h-3" />}
                                className="text-xs px-2 py-0.5 h-6"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleNotificationClick(notification, e);
                                }}
                              >
                                {t('common.view')}
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </>
              );
            }
          })}
        </div>
      </div>
    );
  };

  const totalFiltered = filteredNotifications.length;
  const unreadFiltered = filteredNotifications.filter(n => !n.read).length;

  // Debug log
  useEffect(() => {
    console.log('🔔 [NotificationDropdown] Render state:', {
      totalNotifications: notifications.length,
      filteredNotifications: filteredNotifications.length,
      unreadCount,
      groupedNotifications: {
        today: groupedNotifications.today.length,
        yesterday: groupedNotifications.yesterday.length,
        thisWeek: groupedNotifications.thisWeek.length,
        older: groupedNotifications.older.length,
      }
    });
  }, [notifications, filteredNotifications, unreadCount, groupedNotifications]);

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-full mt-2 w-[420px] bg-white rounded-2xl shadow-2xl border border-gray-200/80 backdrop-blur-sm z-[9999] max-h-[680px] flex flex-col overflow-hidden animate-fade-in"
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
                : notifications.length === 0
                ? 'No notifications available. Notifications will appear here when new events occur.'
                : `No ${filter === 'all' ? '' : filter + ' '}notifications found.`
            }
          />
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
                title="No notifications to display"
                description="Notifications are being filtered or grouped. Try changing the filter."
              />
            )}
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
