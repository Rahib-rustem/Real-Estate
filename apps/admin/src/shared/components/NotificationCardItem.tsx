import { useState } from 'react';
import { Button } from './Button';
import { Badge } from './Badge';
import { ChevronDownIcon, ChevronUpIcon, ApproveIcon, RejectIcon, ViewIcon } from './icons';
import type { Notification } from './NotificationDropdown';

function formatPrice(price: number): string {
  return new Intl.NumberFormat('az-AZ', {
    style: 'currency',
    currency: 'AZN',
    minimumFractionDigits: 0,
  }).format(price);
}

interface NotificationCardItemProps {
  notification: Notification;
  isExpanded: boolean;
  onToggleExpand: (notificationId: string, e: React.MouseEvent) => void;
  onClick: (notification: Notification, e?: React.MouseEvent) => void;
  onCategoryClick: (notification: Notification, e: React.MouseEvent) => void;
  formatTime: (dateString: string) => string;
  getNotificationIcon: (type: Notification['type']) => React.ReactNode;
  navigate: (path: string) => void;
  onClose: () => void;
  t: (key: string, params?: Record<string, any>) => string;
  variant: 'grouped' | 'standalone';
}

export function NotificationCardItem({
  notification,
  isExpanded,
  onToggleExpand,
  onClick,
  onCategoryClick,
  formatTime,
  getNotificationIcon,
  navigate,
  onClose,
  t,
  variant,
}: NotificationCardItemProps) {
  const isStandalone = variant === 'standalone';
  const [imgError, setImgError] = useState(false);
  const [expandedImgError, setExpandedImgError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const containerClasses = `
    group relative transition-[color,background-color,border-color,box-shadow,opacity] duration-300 cursor-pointer
    ${isStandalone ? 'px-4 py-3.5 mx-4 rounded-2xl' : 'px-4 py-3 rounded-xl'}
    ${!notification.read
      ? 'bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-pink-50/30 border border-indigo-200/60 shadow-md shadow-indigo-500/10'
      : isStandalone
        ? 'bg-white border border-gray-200/60 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/5'
        : 'bg-white border border-gray-200/60 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-500/5'
    }
    ${notification.read ? 'opacity-85' : ''}
  `;

  const ImagePlaceholder = ({ size = 'sm' }: { size?: 'sm' | 'lg' }) => (
    <div className={`${size === 'lg' ? 'w-20 h-20' : 'w-14 h-14'} rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 border-2 border-gray-200 shadow-sm flex items-center justify-center flex-shrink-0`}>
      <svg className={`${size === 'lg' ? 'w-8 h-8' : 'w-6 h-6'} text-gray-400`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    </div>
  );

  const renderAvatarOrIcon = () => {
    // Standalone: show avatar when expanded
    if (isStandalone && notification.metadata?.ownerAvatar && isExpanded && !avatarError) {
      return (
        <div className="relative flex-shrink-0">
          <img
            src={notification.metadata.ownerAvatar}
            alt={notification.metadata.ownerName || t('admin.user')}
            className="w-12 h-12 rounded-xl object-cover border-2 border-gray-200 shadow-sm"
            onError={() => setAvatarError(true)}
            loading="lazy"
          />
          {!notification.read && (
            <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-indigo-600 rounded-full border-2 border-white"></div>
          )}
        </div>
      );
    }

    // Grouped: show listing image when expanded
    if (!isStandalone && isExpanded && notification.metadata?.listingImage) {
      if (imgError) {
        return (
          <div className="relative flex-shrink-0">
            <ImagePlaceholder />
            {!notification.read && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-indigo-600 rounded-full border-2 border-white"></div>
            )}
          </div>
        );
      }
      return (
        <div className="relative flex-shrink-0">
          <img
            src={notification.metadata.listingImage}
            alt={t('listings.title')}
            className="w-14 h-14 rounded-xl object-cover border-2 border-gray-200 shadow-sm"
            onError={() => setImgError(true)}
          />
          {!notification.read && (
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-indigo-600 rounded-full border-2 border-white"></div>
          )}
        </div>
      );
    }

    return (
      <div className="flex-shrink-0">
        {getNotificationIcon(notification.type)}
      </div>
    );
  };

  const renderExpandedContent = () => {
    if (!isExpanded) return null;

    return (
      <div className="mt-3 pt-3 border-t border-gray-200/60">
        {/* Listing metadata card */}
        {notification.metadata?.listingId && (
          <div className="flex gap-3 mb-3 p-3 rounded-xl bg-gradient-to-br from-gray-50 to-white border border-gray-200/60">
            {notification.metadata.listingImage && (
              expandedImgError ? (
                <ImagePlaceholder size="lg" />
              ) : (
                <img
                  src={notification.metadata.listingImage}
                  alt={t('listings.title')}
                  className="w-20 h-20 rounded-xl object-cover border-2 border-gray-200 shadow-md flex-shrink-0"
                  onError={() => setExpandedImgError(true)}
                  loading="lazy"
                />
              )
            )}
            <div className="flex-1 min-w-0">
              {notification.metadata.listingPrice && (
                <p className={`text-base font-bold text-gray-900 mb-1 ${isStandalone ? 'bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent' : ''}`}>
                  {formatPrice(notification.metadata.listingPrice)}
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

        {/* User metadata (standalone only, when no listing) */}
        {isStandalone && notification.metadata?.userId && !notification.metadata?.listingId && (
          <div className="text-xs text-gray-600 mb-1.5">
            {notification.metadata.userName && <p>👤 {notification.metadata.userName}</p>}
            {notification.metadata.userEmail && <p>📧 {notification.metadata.userEmail}</p>}
          </div>
        )}

        {/* Transaction metadata (standalone only) */}
        {isStandalone && notification.metadata?.transactionId && (
          <div className="text-xs text-gray-600 mb-1.5">
            {notification.metadata.amount && (
              <p className="font-semibold">💰 {formatPrice(notification.metadata.amount)}</p>
            )}
          </div>
        )}

        {/* Action buttons for listing.created */}
        {notification.metadata?.listingId && notification.metadata?.action === 'listing.created' && (
          <div className={`action-buttons flex gap-2 ${isStandalone ? 'mt-2' : ''}`} onClick={(e) => e.stopPropagation()}>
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
                onClick(notification, e);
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
    );
  };

  return (
    <div
      className={containerClasses}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (!target.closest('.expand-toggle') && !target.closest('.action-buttons')) {
          onClick(notification, e);
        }
      }}
    >
      <div className="flex gap-3 items-start">
        {renderAvatarOrIcon()}

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div className="flex-1 min-w-0">
              <h4 className={`text-sm font-bold leading-tight ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                {notification.title}
              </h4>
              {/* Standalone: owner name when expanded */}
              {isStandalone && isExpanded && notification.metadata?.ownerName && (
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  {notification.metadata.ownerName}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {/* Priority badges (standalone only) */}
              {isStandalone && notification.metadata?.priority === 'urgent' && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-red-500 to-rose-600 text-white">!</span>
              )}
              {isStandalone && notification.metadata?.priority === 'high' && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-gradient-to-r from-yellow-500 to-amber-600 text-white">!</span>
              )}
              {!notification.read && (
                <div className={`bg-indigo-600 rounded-full flex-shrink-0 ${isStandalone ? 'w-2.5 h-2.5 shadow-sm shadow-indigo-500/50' : 'w-2 h-2 mt-1.5'}`} />
              )}
            </div>
          </div>

          <p className={`text-xs text-gray-600 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'} ${isStandalone ? 'mb-1.5' : 'mt-0.5'}`}>
            {notification.message}
          </p>

          {/* Price display (grouped only, inline) */}
          {!isStandalone && notification.metadata?.listingPrice && (
            <p className="text-sm font-bold text-gray-900 mt-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              {formatPrice(notification.metadata.listingPrice)}
            </p>
          )}

          <div className={`flex items-center justify-between ${isStandalone ? 'mt-2.5 pt-2.5' : 'mt-2 pt-2'} border-t border-gray-100`}>
            <p className="text-xs text-gray-400 font-medium">{formatTime(notification.createdAt)}</p>
            <div className="flex items-center gap-2">
              {/* Category badge (standalone only) */}
              {isStandalone && notification.category && (
                <Badge
                  variant="gray"
                  size="sm"
                  className="text-xs cursor-pointer hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition-all duration-200"
                  onClick={(e: React.MouseEvent<HTMLSpanElement>) => onCategoryClick(notification, e)}
                >
                  {notification.category === 'listing' ? t('admin.notificationCategoryListing') :
                   notification.category === 'user' ? t('admin.notificationCategoryUser') :
                   notification.category === 'transaction' ? t('admin.notificationCategoryTransaction') :
                   notification.category === 'system' ? t('admin.notificationCategorySystem') :
                   notification.category === 'moderation' ? t('admin.notificationCategoryModeration') :
                   t('common.unknown')}
                </Badge>
              )}
              <div className="expand-toggle" onClick={(e) => onToggleExpand(notification.id, e)}>
                {isStandalone ? (
                  <Button
                    type="button"
                    className="expand-toggle p-0 h-auto"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => onToggleExpand(notification.id, e)}
                    aria-label={isExpanded ? t('common.collapse') : t('common.expand')}
                    aria-expanded={isExpanded}
                    icon={isExpanded ? (
                      <ChevronUpIcon className="w-4 h-4 text-indigo-600 hover:text-indigo-700 transition-colors" />
                    ) : (
                      <ChevronDownIcon className="w-4 h-4 text-gray-400 hover:text-indigo-600 transition-colors" />
                    )}
                  />
                ) : (
                  isExpanded ? (
                    <ChevronUpIcon className="w-4 h-4 text-indigo-600 cursor-pointer hover:text-indigo-700 transition-colors" />
                  ) : (
                    <ChevronDownIcon className="w-4 h-4 text-gray-400 cursor-pointer hover:text-indigo-600 transition-colors" />
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {renderExpandedContent()}
    </div>
  );
}
