import { createContext, useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { useI18n } from '../contexts/I18nContext';
import { Skeleton } from './Skeleton';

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
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-full max-w-md p-6">
          <Skeleton variant="text" width="60%" height={24} className="mb-4" />
          <Skeleton variant="text" width="100%" height={16} className="mb-2" />
          <Skeleton variant="text" width="100%" height={16} className="mb-2" />
          <Skeleton variant="text" width="80%" height={16} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Redirect to login with return url
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Wait for permissions to load before checking them (only for non-super admins)
  // Super admins don't need permission checks, so we can skip loading for them
  if (requiredPermission && !isSuperAdmin && permissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-full max-w-md p-6">
          <Skeleton variant="text" width="60%" height={24} className="mb-4" />
          <Skeleton variant="text" width="100%" height={16} className="mb-2" />
          <Skeleton variant="text" width="100%" height={16} className="mb-2" />
          <Skeleton variant="text" width="80%" height={16} />
        </div>
      </div>
    );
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
