import { createContext, useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { useI18n } from '@/shared/contexts/I18nContext';

/**
 * Minimal placeholder shown only during auth/permission checks.
 * Each admin page implements its own skeleton that matches its layout (table, cards, form, etc.).
 * There is no shared "default" page-shaped skeleton for content.
 */
function CheckingAccessPlaceholder() {
  const { t } = useI18n();
  return (
    <div
      className="flex flex-col items-center justify-center min-h-[40vh] gap-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div
        className="rounded-full h-10 w-10 border-2 border-gray-300 border-t-indigo-600 animate-spin"
        aria-hidden
      />
      <p className="text-sm text-gray-500">{t('common.loading')}</p>
    </div>
  );
}

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireSuperAdmin?: boolean;
  requiredPermission?: string | string[];
}

interface RoutePermissionContextValue {
  requireSuperAdmin: boolean;
  requiredPermission?: string | string[];
}

const RoutePermissionContext = createContext<RoutePermissionContextValue | null>(null);

export function useRoutePermission() {
  return useContext(RoutePermissionContext);
}

export function ProtectedRoute({ children, requireSuperAdmin = false, requiredPermission }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, isSuperAdmin } = useAuth();
  const { hasPermission, loading: permissionsLoading } = usePermissions();
  const location = useLocation();
  const { t } = useI18n();

  if (isLoading) {
    return <CheckingAccessPlaceholder />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredPermission && !isSuperAdmin && permissionsLoading) {
    return <CheckingAccessPlaceholder />;
  }

  if (requireSuperAdmin && !isSuperAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('admin.accessDenied')}</h1>
          <p className="text-gray-600">{t('admin.superAdminRequired')}</p>
        </div>
      </div>
    );
  }

  if (requiredPermission) {
    const permissionList = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
    const hasRequiredPermission = permissionList.some((permission) => hasPermission(permission));
    if (!hasRequiredPermission && !isSuperAdmin) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('admin.accessDenied')}</h1>
            <p className="text-gray-600">{t('admin.permissionRequired')}</p>
          </div>
        </div>
      );
    }
  }

  return (
    <RoutePermissionContext.Provider value={{ requireSuperAdmin, requiredPermission }}>
      {children}
    </RoutePermissionContext.Provider>
  );
}
