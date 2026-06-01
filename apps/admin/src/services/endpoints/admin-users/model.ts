

// Domain types colocated with this RTK slice
export interface AdminUserWithRole {
  id: string;
  mobileNumber: string;
  profileData?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  isActive: boolean;
  roleId?: string;
  role?: AdminRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminRole {
  id: string;
  name: string;
  description?: string;
  permissionIds?: string[];
  permissions?: AdminPermission[];
}

export interface AdminPermission {
  id: string;
  key: string;
  description?: string;
  module?: string;
}

export interface CreateAdminUserWithRoleDto {
  mobileNumber: string;
  password: string;
  profileData?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  roleId: string;
}
