import { baseApi } from '@/services/baseApi';
import type { AdminUserWithRole, CreateAdminUserWithRoleDto } from './model';

export const adminUsersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllAdminUsersWithRoles: builder.query<AdminUserWithRole[], void>({
      query: () => '/admin/admin-users',
      providesTags: ['AdminUsers'],
    }),
    getAdminUserWithRole: builder.query<AdminUserWithRole, string>({
      query: (adminUserId) => `/admin/admin-users/${adminUserId}`,
      providesTags: (_result, _error, id) => [{ type: 'AdminUsers', id }],
    }),
    createAdminUserWithRole: builder.mutation<
      AdminUserWithRole,
      CreateAdminUserWithRoleDto
    >({
      query: (data) => ({
        url: '/admin/admin-users/with-role',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['AdminUsers'],
    }),
    updateAdminUser: builder.mutation<
      AdminUserWithRole,
      {
        adminUserId: string;
        data: {
          profileData?: { firstName?: string; lastName?: string; email?: string };
          password?: string;
          isActive?: boolean;
        };
      }
    >({
      query: ({ adminUserId, data }) => ({
        url: `/admin/admin-users/${adminUserId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['AdminUsers'],
    }),
    deleteAdminUser: builder.mutation<void, string>({
      query: (adminUserId) => ({
        url: `/admin/admin-users/${adminUserId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['AdminUsers'],
    }),
    assignRoleToAdminUser: builder.mutation<
      AdminUserWithRole,
      { adminUserId: string; roleId: string | null }
    >({
      query: ({ adminUserId, roleId }) => ({
        url: `/admin/admin-users/${adminUserId}/assign-role`,
        method: 'POST',
        body: { roleId: roleId || null },
      }),
      invalidatesTags: ['AdminUsers'],
    }),
  }),
});

export const {
  useGetAllAdminUsersWithRolesQuery,
  useGetAdminUserWithRoleQuery,
  useLazyGetAdminUserWithRoleQuery,
  useCreateAdminUserWithRoleMutation,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useAssignRoleToAdminUserMutation,
} = adminUsersApi;
