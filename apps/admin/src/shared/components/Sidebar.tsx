import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useSidebarPendingCounts } from '@/shared/hooks/useSidebarPendingCounts';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Button } from './Button';
import { Skeleton } from './Skeleton';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void; 
}

interface MenuItem {
  path: string;
  label: string;
  permission: string | null;
  superAdminOnly?: boolean;
  icon: React.ReactNode;
}

export function Sidebar({ isOpen, onClose, onLogout }: SidebarProps) {
  const location = useLocation();
  const { isSuperAdmin } = useAuth();
  const { counts: pendingCounts } = useSidebarPendingCounts();
  const { hasPermission, permissions, loading: permissionsLoading } = usePermissions();
  const { t } = useI18n();

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const getPendingCountForPath = (path: string): number => {
    switch (path) {
      case '/moderation-queue':
        return pendingCounts.moderationQueue;
      case '/business-applications':
        return pendingCounts.businessApplications;
      case '/support-tickets':
        return pendingCounts.supportTickets;
      case '/packages':
        return pendingCounts.packageSubscriptions;
      default:
        return 0;
    }
  };

  const menuItems: MenuItem[] = [
    {
      path: '/statistics',
      label: t('admin.statistics'),
      permission: 'statistics.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      ),
    },
    {
      path: '/moderation-queue',
      label: t('listings.moderationQueue'),
      permission: 'moderation_queue.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
          />
        </svg>
      ),
    },
    {
      path: '/agencies',
      label: t('agencies.title'),
      permission: 'agencies.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
          />
        </svg>
      ),
    },
    {
      path: '/business-applications',
      label: t('admin.businessApplications'),
      permission: 'business_applications.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      ),
    },
    {
      path: '/residential-complexes',
      label: t('admin.residentialComplexes'),
      permission: 'listings.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      ),
    },
    {
      path: '/users',
      label: t('admin.users'),
      permission: 'users.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      ),
    },
    {
      path: '/audit-logs',
      label: t('admin.auditLogs'),
      permission: 'audit_logs.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      ),
    },
    {
      path: '/admin-users',
      label: t('admin.adminUsers'),
      permission: 'admin_users.manage',
      superAdminOnly: true,
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      ),
    },
    {
      path: '/roles-permissions',
      label: `${t('admin.roles')} & ${t('admin.permissions')}`,
      permission: 'roles.manage',
      superAdminOnly: true,
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          />
        </svg>
      ),
    },
    {
      path: '/locations',
      label: t('admin.locations'),
      permission: 'locations.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
    },
    {
      path: '/listings',
      label: t('listings.title'),
      permission: 'listings.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
          />
        </svg>
      ),
    },
    {
      path: '/promotions',
      label: t('admin.promotions'),
      permission: 'promotions.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
          />
        </svg>
      ),
    },
    {
      path: '/packages',
      label: t('admin.packages'),
      permission: 'listings.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
          />
        </svg>
      ),
    },
    {
      path: '/balances',
      label: t('admin.balances'),
      permission: 'listings.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
          />
        </svg>
      ),
    },
    {
      path: '/trials',
      label: t('admin.trials'),
      permission: 'listings.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
    {
      path: '/transactions',
      label: t('admin.transactions'),
      permission: 'transactions.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
          />
        </svg>
      ),
    },
    {
      path: '/cms',
      label: t('admin.cms'),
      permission: 'listings.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
          />
        </svg>
      ),
    },
    {
      path: '/background-music',
      label: t('admin.backgroundMusic'),
      permission: 'cms.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
          />
        </svg>
      ),
    },
    {
      path: '/system/errors',
      label: t('admin.systemErrors', { defaultValue: 'System Errors' }),
      permission: 'settings.manage',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      ),
    },
    {
      path: '/system/backup',
      label: t('admin.systemBackups', { defaultValue: 'System Backups' }),
      permission: 'settings.manage',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
          />
        </svg>
      ),
    },
    {
      path: '/system/paid-services',
      label: t('paidServices.title'),
      permission: 'settings.manage',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
          />
        </svg>
      ),
    },
    {
      path: '/settings',
      label: t('admin.settings'),
      permission: 'settings.manage',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M11.983 5.993a1 1 0 011.034 0l2.5 1.5a1 1 0 00.75.125l2.828-.707a1 1 0 011.207.707l.707 2.828a1 1 0 00.125.75l1.5 2.5a1 1 0 010 1.034l-1.5 2.5a1 1 0 00-.125.75l.707 2.828a1 1 0 01-.707 1.207l-2.828.707a1 1 0 00-.75.125l-2.5 1.5a1 1 0 01-1.034 0l-2.5-1.5a1 1 0 00-.75-.125l-2.828.707a1 1 0 01-1.207-.707l-.707-2.828a1 1 0 00-.125-.75l-1.5-2.5a1 1 0 010-1.034l1.5-2.5a1 1 0 00.125-.75l-.707-2.828a1 1 0 01.707-1.207l2.828-.707a1 1 0 00.75-.125l2.5-1.5z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 15a3 3 0 100-6 3 3 0 000 6z"
          />
        </svg>
      ),
    },
    {
      path: '/taxonomy',
      label: t('admin.taxonomy'),
      permission: 'taxonomy.manage',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 7h10M7 12h7M7 17h4"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z"
          />
        </svg>
      ),
    },
    {
      path: '/user-management',
      label: t('admin.userManagement'),
      permission: 'user_management.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
    },
    {
      path: '/support-tickets',
      label: t('admin.supportTickets'),
      permission: 'support.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      ),
    },
    {
      path: '/newsletter-subscribers',
      label: t('admin.newsletterSubscribers'),
      permission: 'newsletter_subscribers.read',
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
    },
  ];

  // Check if user has permission for a module
  // IMPORTANT: Only check for exact permission match to prevent showing menu items
  // that share the same permission key (e.g., users.read for multiple menu items)
  const hasModuleAccess = (permission: string | null): boolean => {
    if (!permission) return true; // No permission required
    
    // If permissions are still loading or empty, don't grant access (wait for permissions to load)
    if (permissionsLoading || permissions.length === 0) {
      return false;
    }
    
    // Only check for exact permission match
    // This ensures that if multiple menu items use the same permission,
    // they will all show/hide together (which is the intended behavior)
    // If you want different menu items to have different visibility,
    // they should use different permission keys
    return hasPermission(permission);
  };

  // Determine if we should show loading skeleton
  // Show skeleton if: permissions are loading OR permissions are empty (waiting for API response)
  // This ensures we keep showing skeleton until permissions API response is received
  const showSkeleton = !isSuperAdmin && (permissionsLoading || permissions.length === 0);
  
  // Filter menu items based on permissions and super admin status
  // IMPORTANT: Only filter when permissions are fully loaded (not loading AND not empty)
  const visibleMenuItems = (() => {
    // If we should show skeleton, return empty array (will show skeleton)
    if (showSkeleton) {
      return [];
    }
    
    // Permissions are loaded, filter menu items
    return menuItems.filter((item) => {
      // Super admin has access to everything
      if (isSuperAdmin) {
        return true;
      }

      // Super admin only items - hide for non-super admins
      if (item.superAdminOnly) {
        return false;
      }

      // Permission-based items - show only if user has the permission
      if (item.permission) {
        return hasModuleAccess(item.permission);
      }

      return true;
    });
  })();

  // Skeleton component for sidebar loading state
  const SidebarSkeleton = () => (
    <div className="space-y-2 px-3">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div key={i} className="flex items-center space-x-3 px-4 py-3">
          <Skeleton variant="rectangular" width={20} height={20} className="rounded-md" />
          <Skeleton variant="text" width="70%" height={16} />
        </div>
      ))}
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-72 bg-gradient-to-b from-white via-white to-gray-50/50 backdrop-blur-xl shadow-2xl border-r border-gray-200/60 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo/Brand */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200/60 bg-gradient-to-br from-blue-50/80 via-white to-white">
            <Link to="/" className="flex items-center space-x-3 hover:opacity-80 transition-opacity">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/40 ring-4 ring-blue-100/50">
                <svg
                  className="w-8 h-8 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent tracking-tight">
                  {t('admin.title')}
                </h1>
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-0.5">{t('admin.dashboard')}</p>
              </div>
            </Link>
            {/* Close button for mobile */}
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="lg:hidden p-2.5 h-auto hover:bg-gray-100/80 active:bg-gray-200 rounded-xl transition-all duration-200 hover:scale-110 active:scale-95 group"
              aria-label={t('common.closeMenu')}
              icon={(
                <svg
                  className="w-6 h-6 text-gray-500 group-hover:text-gray-700 transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
            />
          </div>

          {/* Navigation Menu */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent hover:scrollbar-thumb-gray-400">
            {showSkeleton ? (
              <SidebarSkeleton />
            ) : visibleMenuItems.length === 0 ? (
              <div className="px-4 py-8 text-center text-gray-500 text-sm">
                <p>{t('admin.noMenuItems') || 'No menu items available'}</p>
                <p className="text-xs mt-2 text-gray-400">
                  Permissions: {permissions.length > 0 ? permissions.join(', ') : 'None loaded'}
                </p>
              </div>
            ) : (
              visibleMenuItems.map((item) => {
                const active = isActive(item.path);
                const pendingCount = getPendingCountForPath(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className={`group relative flex items-center space-x-3.5 px-4 py-3 rounded-xl transition-all duration-200 ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 font-semibold scale-[1.02]'
                        : 'text-gray-700 hover:bg-gray-100/80 hover:text-gray-900 hover:shadow-md hover:scale-[1.01]'
                    }`}
                  >
                    <span className={`transition-all duration-200 flex-shrink-0 ${
                      active
                        ? 'text-white scale-110'
                        : 'text-gray-500 group-hover:text-blue-600 group-hover:scale-110'
                    }`}>
                      {item.icon}
                    </span>
                    <span className="flex-1 font-medium text-sm">{item.label}</span>
                    {pendingCount > 0 && (
                      <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold rounded-full px-2.5 py-1 min-w-[26px] text-center shadow-lg ring-2 ${
                        active
                          ? 'bg-white/20 text-white ring-white/30'
                          : 'bg-gradient-to-r from-red-500 to-red-600 text-white ring-red-100 animate-pulse'
                      }`}>
                        {pendingCount > 99 ? '99+' : pendingCount}
                      </span>
                    )}
                    {active && (
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-10 bg-white/40 rounded-l-full"></div>
                    )}
                  </Link>
                );
              })
            )}
          </nav>

          {/* Logout Button at Bottom */}
          <div className="border-t border-gray-200/60 p-4 bg-gradient-to-t from-gray-50/80 via-white to-transparent">
            <Button
              onClick={() => {
                onLogout();
                onClose();
              }}
              variant="ghost"
              size="md"
              className="w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl text-gray-700 hover:bg-gradient-to-r hover:from-red-50 hover:to-red-50/80 hover:text-red-600 transition-all duration-200 hover:shadow-lg hover:shadow-red-100/50 group font-semibold"
              icon={(
                <svg
                  className="w-5 h-5 text-gray-500 group-hover:text-red-600 transition-all duration-200 group-hover:scale-110"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              )}
            >
              <span className="text-sm">{t('auth.logout')}</span>
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
