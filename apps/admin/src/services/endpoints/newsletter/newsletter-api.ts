import { baseApi } from '@/services/baseApi';
import type {
  NewsletterSubscriber,
  NewsletterStats,
} from './model';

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
