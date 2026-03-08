import { baseApi } from './baseApi';

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category?: 'listing' | 'user' | 'system' | 'moderation' | 'transaction';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
  metadata?: Record<string, unknown>;
}

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<
      { notifications: Notification[]; total: number },
      { limit?: number; offset?: number; read?: boolean; category?: string; type?: string; metadataSource?: string } | void
    >({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();
        if (params?.limit) searchParams.set('limit', String(params.limit));
        if (params?.offset) searchParams.set('offset', String(params.offset));
        if (params?.read !== undefined) searchParams.set('read', String(params.read));
        if (params?.category) searchParams.set('category', params.category);
        if (params?.type) searchParams.set('type', params.type);
        if (params?.metadataSource) searchParams.set('metadataSource', params.metadataSource);
        const qs = searchParams.toString();
        return { url: `/admin/notifications${qs ? `?${qs}` : ''}` };
      },
      providesTags: ['Notifications'],
    }),
    getNotification: builder.query<Notification, string>({
      query: (id) => `/admin/notifications/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Notifications', id }],
    }),
    markNotificationAsRead: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/notifications/${id}/read`,
        method: 'PUT',
      }),
      invalidatesTags: ['Notifications'],
    }),
    markAllNotificationsAsRead: builder.mutation<void, void>({
      query: () => ({
        url: '/admin/notifications/read-all',
        method: 'PUT',
      }),
      invalidatesTags: ['Notifications'],
    }),
    deleteNotification: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/notifications/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Notifications'],
    }),
    getUnreadNotificationCount: builder.query<number, string[] | void>({
      query: (categories) => ({
        url: '/admin/notifications/unread-count',
        params: categories?.length ? { categories: categories.join(',') } : undefined,
      }),
      transformResponse: (response: { count: number }) => response.count,
      providesTags: ['Notifications'],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useLazyGetNotificationsQuery,
  useGetNotificationQuery,
  useLazyGetNotificationQuery,
  useMarkNotificationAsReadMutation,
  useMarkAllNotificationsAsReadMutation,
  useDeleteNotificationMutation,
  useGetUnreadNotificationCountQuery,
  useLazyGetUnreadNotificationCountQuery,
} = notificationsApi;
