import { baseApi } from './baseApi';
import type { User } from '@apartments/shared';

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, { mobileNumber: string; password: string }>({
      query: (body) => ({
        url: '/auth/admin/login',
        method: 'POST',
        body,
      }),
    }),
    register: builder.mutation<
      AuthResponse,
      { mobileNumber: string; password: string; firstName?: string; lastName?: string }
    >({
      query: (body) => ({
        url: '/auth/admin/register',
        method: 'POST',
        body,
      }),
    }),
    getCurrentUser: builder.query<User, void>({
      query: () => '/users/me',
      providesTags: ['Users'],
    }),
    checkIsAdmin: builder.query<{ isAdmin: boolean }, void>({
      query: () => '/admin/me/is-admin',
    }),
    checkIsSuperAdmin: builder.query<{ isSuperAdmin: boolean }, void>({
      query: () => '/admin/me/is-super-admin',
    }),
    forgotPassword: builder.mutation<{ message: string; resetCode?: string }, { mobileNumber: string }>({
      query: (body) => ({
        url: '/auth/admin/forgot-password',
        method: 'POST',
        body,
      }),
    }),
    resetPassword: builder.mutation<
      { message: string },
      { mobileNumber: string; code: string; newPassword: string }
    >({
      query: (body) => ({
        url: '/auth/admin/reset-password',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetCurrentUserQuery,
  useLazyGetCurrentUserQuery,
  useCheckIsAdminQuery,
  useLazyCheckIsAdminQuery,
  useCheckIsSuperAdminQuery,
  useLazyCheckIsSuperAdminQuery,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
