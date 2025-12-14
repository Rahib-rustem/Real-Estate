import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getAdminUserWithRole } from '../lib/api';

export function usePermissions() {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPermissions() {
      if (!user || !isAdmin) {
        setPermissions([]);
        setLoading(false);
        return;
      }

      if (isSuperAdmin) {
        // Super admin has all permissions
        setPermissions(['*']);
        setLoading(false);
        return;
      }

      try {
        // For non-super admins, fetch their permissions
        const adminUser = await getAdminUserWithRole(user.id);
        console.log('Admin user with role:', adminUser);
        if (adminUser?.role?.permissions) {
          const permissionKeys = adminUser.role.permissions.map((p: any) => p.key);
          console.log('Loaded permissions:', permissionKeys);
          setPermissions(permissionKeys);
        } else {
          console.warn('No permissions found for admin user:', adminUser);
          setPermissions([]);
        }
      } catch (error) {
        console.error('Failed to load permissions:', error);
        setPermissions([]);
      } finally {
        setLoading(false);
      }
    }

    loadPermissions();
  }, [user, isAdmin, isSuperAdmin]);

  const hasPermission = (permission: string): boolean => {
    if (isSuperAdmin) return true; // Super admin has all permissions
    if (permissions.includes('*')) return true; // Wildcard permission
    const hasPerm = permissions.includes(permission);
    if (!hasPerm) {
      console.log(`Permission check failed: ${permission}. Available permissions:`, permissions);
    }
    return hasPerm;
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

