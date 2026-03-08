import { useState, useEffect } from 'react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLazyGetAdminUserWithRoleQuery } from '@/api/adminUsersApi';

export function usePermissions() {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchAdminUser] = useLazyGetAdminUserWithRoleQuery();

  useEffect(() => {
    let isMounted = true; // Track if component is still mounted
    
    async function loadPermissions() {
      // Reset state at start
      setLoading(true);
      setPermissions([]);
      
      if (!user || !isAdmin) {
        if (isMounted) {
          setPermissions([]);
          setLoading(false);
        }
        return;
      }

      if (isSuperAdmin) {
        // Super admin has all permissions
        if (isMounted) {
          setPermissions(['*']);
          setLoading(false);
        }
        return;
      }

      try {
        // For non-super admins, fetch their permissions
        // IMPORTANT: This now uses direct API call (not cached) to ensure fresh data on refresh
        const result = await fetchAdminUser(user.id);
        const adminUser = result.data;
        
        if (!isMounted) {
          return;
        }
        
        if (adminUser?.role?.permissions && Array.isArray(adminUser.role.permissions) && adminUser.role.permissions.length > 0) {
          // Extract permission keys - handle both object format {key: "...", ...} and string format
          const permissionKeys = adminUser.role.permissions.map((p: any) => {
            if (typeof p === 'string') {
              return p;
            }
            // Handle object format: {id: "...", key: "agencies.read", description: "..."}
            const key = p.key || p.id || p;
            return key;
          }).filter(Boolean);
          
          // CRITICAL: Set permissions first, then loading to false
          // React batches state updates, but setting permissions first ensures they're available
          if (isMounted) {
            setPermissions(permissionKeys);
            setLoading(false);
          }
        } else {
          if (isMounted) {
            setPermissions([]);
            setLoading(false);
          }
        }
      } catch (error) {
        if (isMounted) {
          setPermissions([]);
          setLoading(false);
        }
      }
    }

    loadPermissions();
    
    // Cleanup function
    return () => {
      isMounted = false;
    };
  }, [user, isAdmin, isSuperAdmin, fetchAdminUser]);

  const hasPermission = (permission: string): boolean => {
    if (isSuperAdmin) return true; // Super admin has all permissions
    if (permissions.includes('*')) return true; // Wildcard permission
    
    // Simple exact match (case-insensitive)
    const normalizedPermission = permission.toLowerCase().trim();
    const normalizedPermissions = permissions.map(p => String(p).toLowerCase().trim());
    
    return normalizedPermissions.includes(normalizedPermission);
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

