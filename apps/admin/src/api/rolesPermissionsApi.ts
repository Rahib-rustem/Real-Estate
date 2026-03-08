import { baseApi } from './baseApi';

// Types from lib/api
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

export const rolesPermissionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllRoles: builder.query<Role[], { sortFirstByName?: string } | void>({
      query: (params) => ({
        url: '/admin/roles',
        params: params || undefined,
      }),
      providesTags: ['Roles'],
    }),
    getAllPermissions: builder.query<Permission[], void>({
      query: () => '/admin/permissions',
      providesTags: ['Permissions'],
    }),
    createPermission: builder.mutation<
      Permission,
      { key: string; description?: string }
    >({
      query: ({ key, description }) => ({
        url: '/admin/permissions',
        method: 'POST',
        body: { key, description },
      }),
      invalidatesTags: ['Permissions'],
    }),
    createPermissions: builder.mutation<Permission[], string[]>({
      query: (keys) => ({
        url: '/admin/permissions/batch',
        method: 'POST',
        body: { keys },
      }),
      invalidatesTags: ['Permissions'],
    }),
    createRole: builder.mutation<Role, CreateRoleDto>({
      query: (data) => ({
        url: '/admin/roles',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Roles'],
    }),
    updateRolePermissions: builder.mutation<
      Role,
      { roleId: string; permissionIds: string[] }
    >({
      query: ({ roleId, permissionIds }) => ({
        url: `/admin/roles/${roleId}/permissions`,
        method: 'PUT',
        body: { permissionIds },
      }),
      invalidatesTags: ['Roles'],
    }),
    getRoleWithPermissions: builder.query<Role, string>({
      query: (roleId) => `/admin/roles/${roleId}`,
      providesTags: (_result, _error, id) => [{ type: 'Roles', id }],
    }),
    deleteRole: builder.mutation<void, string>({
      query: (roleId) => ({
        url: `/admin/roles/${roleId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Roles'],
    }),
  }),
});

export const {
  useGetAllRolesQuery,
  useGetAllPermissionsQuery,
  useCreatePermissionMutation,
  useCreatePermissionsMutation,
  useCreateRoleMutation,
  useUpdateRolePermissionsMutation,
  useGetRoleWithPermissionsQuery,
  useDeleteRoleMutation,
} = rolesPermissionsApi;
