

// Domain types colocated with this RTK slice
export interface Role {
  id: string;
  name: string;
  description?: string;
  permissionIds?: string[];
  permissions?: Permission[];
}

export interface Permission {
  id: string;
  key: string;
  description?: string;
  module?: string;
}

export interface CreateRoleDto {
  name: string;
  description?: string;
  permissionIds?: string[];
}
