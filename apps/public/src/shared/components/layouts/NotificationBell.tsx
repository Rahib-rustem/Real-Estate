'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { getListingNotifications, getUnreadNotificationsCount, markNotificationsAsViewed, ListingNotification } from '@/shared/libs/api';
import { useI18n } from '@/shared/contexts/I18nContext';

export function NotificationBell() {
  const { t } = useI18n();
  const [notifications, setNotifications] = useState<ListingNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadNotifications();

    // Refresh notifications every 2 minutes
    const interval = setInterval(() => {
      loadNotifications();
    }, 120000);

    // Listen for custom refresh event (e.g., after listing creation)
    const handleRefresh = () => {
      // Refresh immediately and then after delays to catch async rejections
      loadNotifications();
      setTimeout(() => loadNotifications(), 3000); // Catch async rejections
      setTimeout(() => loadNotifications(), 8000); // Final check for slow async rejections
    };
    window.addEventListener('refreshNotifications', handleRefresh);

    return () => {
      clearInterval(interval);
      window.removeEventListener('refreshNotifications', handleRefresh);
    };
  }, []);

  useEffect(() => {
    // Click outside to close dropdown
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showDropdown]);

  async function loadNotifications() {
    try {
      const data = await getListingNotifications();
      setNotifications(data);
      setUnreadCount(getUnreadNotificationsCount(data));
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  }

  function handleBellClick() {
    const opening = !showDropdown;
    setShowDropdown(!showDropdown);
    if (opening) {
      // Refetch so user sees latest (e.g. after moderator approved → payment_pending)
      loadNotifications();
      markNotificationsAsViewed();
      setUnreadCount(0);
    }
  }

  function getStatusText(status: string): string {
    if (status === 'payment_pending') {
      return t('notifications.paymentRequired') || 'Ödəniş tələb olunur';
    }
    if (status === 'pending') {
      return t('notifications.pending') || 'Yoxlanışda';
    }
    switch (status) {
      case 'approved':
      case 'published':
        return t('notifications.approved') || 'Təsdiqləndi';
      case 'rejected':
        return t('notifications.rejected') || 'Rədd edildi';
      default:
        return status;
    }
  }

  function getStatusColor(status: string): string {
    switch (status) {
      case 'payment_pending':
        return 'text-amber-700 bg-amber-50';
      case 'approved':
      case 'published':
        return 'text-green-600 bg-green-50';
      case 'rejected':
        return 'text-red-600 bg-red-50';
      case 'pending':
        return 'text-yellow-600 bg-yellow-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  }

  /** Link for notification: payment_pending goes to cabinet Ödəniş gözləyir tab */
  function getNotificationLink(notification: ListingNotification): string {
    if (notification.status === 'payment_pending') {
      return '/cabinet?tab=listings&filter=payment_pending';
    }
    return `/listings/${notification.id}`;
  }

  // Helper function to truncate title
  function truncateTitle(title: string, maxLength: number = 50): string {
    if (!title) return 'Başlıqsız elan';
    if (title.length <= maxLength) return title;
    return title.substring(0, maxLength) + '...';
  }

  // Helper function to get fix recommendation based on rejection reason
  function getFixRecommendation(rejectionReason: string | null): string {
    if (!rejectionReason) return '';
    
    const reason = rejectionReason.toLowerCase();
    
    if (reason.includes('şəkillər') || reason.includes('image')) {
      return 'Həll: Yeni şəkillər yükləyin və ya mövcud elanınızı redaktə edin.';
    }
    if (reason.includes('telefon') || reason.includes('phone')) {
      return 'Həll: Mövcud elanınızı redaktə edin və ya yuxarıda göstərmək üçün promosiyondan istifadə edin.';
    }
    if (reason.includes('oxşar') || reason.includes('similar') || reason.includes('duplicate')) {
      return 'Həll: Mövcud elanınızı redaktə edin və ya yeni məlumatlarla yenidən yaradın.';
    }
    if (reason.includes('başlıq') || reason.includes('title')) {
      return 'Həll: Başlığı düzəldin və yenidən göndərin.';
    }
    if (reason.includes('təsvir') || reason.includes('description')) {
      return 'Həll: Təsviri düzəldin və yenidən göndərin.';
    }
    return 'Həll: Məlumatları yoxlayın və yenidən göndərin.';
  }

  function formatTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return t('notifications.justNow') || 'İndicə';
    if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? (t('notifications.minuteAgo') || 'dəqiqə əvvəl') : (t('notifications.minutesAgo') || 'dəqiqə əvvəl')}`;
    if (diffHours < 24) return `${diffHours} ${t('notifications.hoursAgo') || 'saat əvvəl'}`;
    if (diffDays < 30) return `${diffDays} ${t('notifications.daysAgo') || 'gün əvvəl'}`;
    return date.toLocaleDateString('az-AZ');
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Icon with Badge */}
      <button
        onClick={handleBellClick}
        className="p-2.5 hover:bg-gray-100 rounded-lg transition-colors relative"
        aria-label={t('notifications.title') || 'Bildirişlər'}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <svg className="w-6 h-6" fill="none" stroke="#4B5563" viewBox="0 0 24 24" style={{ display: 'block' }}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            stroke="#4B5563"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {/* Unread Badge */}
        {unreadCount > 0 && (
          <span
            className="absolute top-1 right-1 flex items-center justify-center w-5 h-5 text-xs font-bold text-white rounded-full"
            style={{ backgroundColor: '#ef4444', fontSize: '10px' }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border border-gray-200 z-[110] max-h-[500px] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <h3 className="font-semibold text-gray-900">
              {t('notifications.title') || 'Bildirişlər'}
            </h3>
          </div>

          {/* Notifications List */}
          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="p-4 space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="p-3 border border-gray-200 rounded-lg">
                    <div className="h-3 w-16 bg-gray-200 rounded animate-pulse mb-2"></div>
                    <div className="h-4 w-48 bg-gray-200 rounded animate-pulse mb-2"></div>
                    <div className="h-3 w-32 bg-gray-200 rounded animate-pulse"></div>
                  </div>
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <svg className="w-12 h-12 mx-auto mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <p className="text-sm">{t('notifications.empty') || 'Bildiriş yoxdur'}</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map((notification) => (
                  <Link
                    key={notification.id}
                    href={getNotificationLink(notification)}
                    onClick={() => setShowDropdown(false)}
                    className="block px-4 py-3 hover:bg-gray-50 transition-colors"
                  >
                    {/* Status Badge */}
                    <div className="flex items-start justify-between mb-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(notification.status)}`}>
                        {notification.status === 'rejected' ? '❌' : notification.status === 'payment_pending' ? '💰' : notification.status === 'pending' ? '⏳' : '✅'} {getStatusText(notification.status)}
                      </span>
                      <span className="text-xs text-gray-500 ml-2">
                        {formatTimeAgo(notification.updatedAt)}
                      </span>
                    </div>

                    {/* Listing Title and ID */}
                    <div className="mb-2">
                      <h4 className="text-sm font-medium text-gray-900 line-clamp-1">
                        {truncateTitle(notification.title || t('notifications.untitled') || 'Başlıqsız elan', 50)}
                      </h4>
                      {notification.listingId && (
                        <p className="text-xs text-gray-500 mt-1">
                          ID: {notification.listingId.substring(0, 8)}...
                        </p>
                      )}
                    </div>

                    {/* Success Message for Published/Approved */}
                    {(notification.status === 'approved' || notification.status === 'published') && (
                      <div className="mt-2 p-2 bg-green-50 border border-green-100 rounded text-xs">
                        <p className="text-green-800 font-medium">
                          ✅ Elanınız uğurla dərc edildi
                        </p>
                      </div>
                    )}

                    {/* Payment required - link opens cabinet Ödəniş gözləyir */}
                    {notification.status === 'payment_pending' && (
                      <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded text-xs">
                        <p className="text-amber-800 font-medium">
                          Elanınız təsdiqləndi. Dərc üçün 3 AZN ödəyin.
                        </p>
                        <p className="text-amber-700 mt-1">
                          Mənim elanlarım → Ödəniş gözləyir
                        </p>
                      </div>
                    )}

                    {/* Rejection Reason and Fix Recommendation */}
                    {notification.status === 'rejected' && notification.rejectionReason && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-100 rounded text-xs">
                        <p className="font-medium text-red-800 mb-1">
                          {t('notifications.rejectionReason') || 'Rədd səbəbi:'}
                        </p>
                        <p className="text-red-700 mb-2">
                          {notification.rejectionReason}
                        </p>
                        <p className="text-red-600 font-medium border-t border-red-200 pt-2">
                          {getFixRecommendation(notification.rejectionReason)}
                        </p>
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="border-t border-gray-200 bg-gray-50 px-4 py-2">
              <Link
                href="/cabinet"
                onClick={() => setShowDropdown(false)}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium block text-center"
              >
                {t('notifications.viewAll') || 'Bütün elanları gör'}
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
