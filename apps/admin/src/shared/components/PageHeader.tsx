import React from 'react';
import { Button } from './Button';
import { Badge } from './Badge';
import { useRoutePermission } from './ProtectedRoute';
import { useI18n } from '@/shared/contexts/I18nContext';

interface PageHeaderProps {
  title: string;
  description?: string;
  meta?: React.ReactNode;
  showPermissions?: boolean;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'success' | 'danger' | 'secondary' | 'ghost';
    icon?: React.ReactNode;
    disabled?: boolean;
    isLoading?: boolean;
  };
  breadcrumbs?: Array<{ label: string; href?: string }>;
}

export function PageHeader({ title, description, meta, showPermissions = true, action, breadcrumbs }: PageHeaderProps) {
  const { t } = useI18n();
  const routePermissions = useRoutePermission();
  const permissionList = routePermissions?.requiredPermission
    ? Array.isArray(routePermissions.requiredPermission)
      ? routePermissions.requiredPermission
      : [routePermissions.requiredPermission]
    : [];
  return (
    <div className="mb-6">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="flex mb-4" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <li key={index} className="flex items-center">
                {index > 0 && (
                  <svg className="w-4 h-4 text-gray-400 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                )}
                {crumb.href ? (
                  <a href={crumb.href} className="text-gray-500 hover:text-gray-700">
                    {crumb.label}
                  </a>
                ) : (
                  <span className="text-gray-900 font-medium">{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
          {description && (
            <p className="mt-2 text-sm text-gray-600">{description}</p>
          )}
          {(meta || (showPermissions && (routePermissions?.requireSuperAdmin || permissionList.length > 0))) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {showPermissions && routePermissions?.requireSuperAdmin && (
                <Badge variant="warning" size="sm">
                  {t('admin.superAdminRequired')}
                </Badge>
              )}
              {showPermissions && permissionList.map((permission) => (
                <Badge key={permission} variant="info" size="sm">
                  {permission}
                </Badge>
              ))}
              {meta}
            </div>
          )}
        </div>
        {action && (
          <Button
            variant={action.variant || 'primary'}
            onClick={action.onClick}
            icon={action.icon}
            disabled={action.disabled}
            isLoading={action.isLoading}
          >
            {action.label}
          </Button>
        )}
      </div>
    </div>
  );
}
