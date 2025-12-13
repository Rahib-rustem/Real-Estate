import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getAdminUserWithRole } from '../lib/api';

export function usePermissions() {
  const { user, isSuperAdmin } = useAuth();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPermissions() {
      if (!user || !isSuperAdmin) {
        try {
          // For non-super admins, fetch their permissions
          const adminUser = await getAdminUserWithRole(user.id);
          if (adminUser?.role?.permissions) {
            setPermissions(adminUser.role.permissions.map((p: any) => p.key));
          }
        } catch (error) {
          console.error('Failed to load permissions:', error);
          setPermissions([]);
        }
      } else {
        // Super admin has all permissions
        setPermissions(['*']);
      }
      setLoading(false);
    }

    if (user) {
      loadPermissions();
    } else {
      setLoading(false);
    }
  }, [user, isSuperAdmin]);

  const hasPermission = (permission: string): boolean => {
    if (isSuperAdmin) return true; // Super admin has all permissions
    if (permissions.includes('*')) return true; // Wildcard permission
    return permissions.includes(permission);
  };

  const hasAnyPermission = (permissionList: string[]): boolean => {
    if (isSuperAdmin) return true;
    return permissionList.some((perm) => hasPermission(perm));
  };

  return {
    permissions,
    hasPermission,
    hasAnyPermission,
    loading,
  };
}

