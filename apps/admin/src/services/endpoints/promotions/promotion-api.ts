import { baseApi } from '@/services/baseApi';

import type { PromotionAnalytics, PromotionPricing, PromotionRefund, PromotionWithListing } from './model';

export const promotionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllPromotions: builder.query<
      { data: PromotionWithListing[]; total: number; page: number; limit: number; totalPages: number },
      { page?: number; limit?: number; status?: string; type?: string } | void
    >({
      query: (filters) => ({
        url: '/admin/promotions',
        params: filters || undefined,
      }),
      providesTags: ['Promotions'],
    }),
    getPromotionAnalytics: builder.query<PromotionAnalytics, void>({
      query: () => '/admin/promotions/analytics',
      providesTags: ['Promotions'],
    }),
    getPromotionAggregateStats: builder.query<
      {
        statusCounts: Record<string, number>;
        typeCounts: Record<string, number>;
        totalImpressions: number;
        totalClicks: number;
        totalPromotions: number;
      },
      { startDate?: string; endDate?: string } | void
    >({
      query: (params) => ({
        url: '/admin/promotions/analytics/aggregate',
        params: params || undefined,
      }),
      providesTags: ['Promotions'],
    }),
    getPromotionPricing: builder.query<PromotionPricing[], void>({
      query: () => '/admin/promotions/pricing',
      providesTags: ['Promotions'],
    }),
    updatePromotionPricing: builder.mutation<
      PromotionPricing,
      { type: string; pricing: Partial<PromotionPricing> }
    >({
      query: ({ type, pricing }) => ({
        url: `/admin/promotions/pricing/${type}`,
        method: 'PUT',
        body: pricing,
      }),
      invalidatesTags: ['Promotions'],
    }),
    deactivatePromotion: builder.mutation<void, string>({
      query: (promotionId) => ({
        url: `/admin/promotions/${promotionId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Promotions'],
    }),
    refundPromotion: builder.mutation<
      { success: boolean; refund: Record<string, unknown>; promotion: Record<string, unknown> },
      { promotionId: string; refundType: 'full' | 'partial'; reason: string }
    >({
      query: ({ promotionId, refundType, reason }) => ({
        url: `/admin/promotions/${promotionId}/refund`,
        method: 'POST',
        body: { refundType, reason },
      }),
      invalidatesTags: ['Promotions', 'Transactions'],
    }),
    extendPromotion: builder.mutation<
      PromotionWithListing,
      { promotionId: string; additionalDays: number }
    >({
      query: ({ promotionId, additionalDays }) => ({
        url: `/admin/promotions/${promotionId}/extend`,
        method: 'POST',
        body: { additionalDays },
      }),
      invalidatesTags: ['Promotions'],
    }),
    renewPromotion: builder.mutation<
      PromotionWithListing,
      { promotionId: string; durationDays: number }
    >({
      query: ({ promotionId, durationDays }) => ({
        url: `/admin/promotions/${promotionId}/renew`,
        method: 'POST',
        body: { durationDays },
      }),
      invalidatesTags: ['Promotions'],
    }),
    createFreePromotion: builder.mutation<
      PromotionWithListing,
      {
        listingId: string;
        type: 'highlight' | 'featured' | 'top_placement';
        durationDays: number;
      }
    >({
      query: (data) => ({
        url: '/admin/promotions/create-free',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Promotions'],
    }),
    bulkDeactivatePromotions: builder.mutation<{ deactivated: number; failed: number }, string[]>({
      query: (promotionIds) => ({
        url: '/admin/promotions/bulk-deactivate',
        method: 'POST',
        body: { promotionIds },
      }),
      invalidatesTags: ['Promotions'],
    }),
    getPromotionRefunds: builder.query<
      {
        data: PromotionRefund[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      },
      { page?: number; limit?: number; promotionId?: string; status?: string } | void
    >({
      query: (filters) => ({
        url: '/admin/promotions/refunds',
        params: filters || undefined,
      }),
      providesTags: ['Promotions'],
    }),
  }),
});

export const {
  useGetAllPromotionsQuery,
  useGetPromotionAnalyticsQuery,
  useGetPromotionAggregateStatsQuery,
  useGetPromotionPricingQuery,
  useUpdatePromotionPricingMutation,
  useDeactivatePromotionMutation,
  useRefundPromotionMutation,
  useExtendPromotionMutation,
  useRenewPromotionMutation,
  useCreateFreePromotionMutation,
  useBulkDeactivatePromotionsMutation,
  useGetPromotionRefundsQuery,
} = promotionsApi;
