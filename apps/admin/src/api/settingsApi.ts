import { baseApi } from './baseApi';
import type { AdminSettingsPayload } from '@/lib/api';

export type { AdminSettingsPayload };

export const settingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminSettings: builder.query<AdminSettingsPayload, void>({
      query: () => '/admin/settings',
      providesTags: ['Settings'],
    }),
    updateAdminSettings: builder.mutation<AdminSettingsPayload, AdminSettingsPayload>({
      query: (payload) => ({
        url: '/admin/settings',
        method: 'PUT',
        body: payload,
      }),
      invalidatesTags: ['Settings'],
    }),
  }),
});

export const { useGetAdminSettingsQuery, useUpdateAdminSettingsMutation } = settingsApi;
