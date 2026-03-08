import { baseApi } from './baseApi';

export interface NewsletterSubscriber {
  id: string;
  email: string;
  isActive: boolean;
  isVerified: boolean;
  subscriptionSource?: string;
  createdAt: string;
  updatedAt: string;
  unsubscribedAt?: string;
  verifiedAt?: string;
}

export interface NewsletterStats {
  total: number;
  active: number;
  verified: number;
  unsubscribed: number;
}

export const newsletterApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNewsletterSubscribers: builder.query<NewsletterSubscriber[], boolean | void>({
      query: (activeOnly) => ({
        url: '/newsletter/subscribers',
        params: activeOnly ? { activeOnly: 'true' } : undefined,
      }),
      providesTags: ['Newsletter'],
    }),
    getNewsletterStats: builder.query<NewsletterStats, void>({
      query: () => '/newsletter/stats',
      providesTags: ['Newsletter'],
    }),
    deleteNewsletterSubscriber: builder.mutation<void, string>({
      query: (id) => ({
        url: `/newsletter/subscribers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Newsletter'],
    }),
    approveNewsletterSubscriber: builder.mutation<NewsletterSubscriber, string>({
      query: (id) => ({
        url: `/newsletter/subscribers/${id}/approve`,
        method: 'POST',
      }),
      transformResponse: (response: { subscriber: NewsletterSubscriber }) => response.subscriber,
      invalidatesTags: ['Newsletter'],
    }),
  }),
});

export const {
  useGetNewsletterSubscribersQuery,
  useGetNewsletterStatsQuery,
  useDeleteNewsletterSubscriberMutation,
  useApproveNewsletterSubscriberMutation,
} = newsletterApi;
