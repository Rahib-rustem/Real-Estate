import { baseApi } from './baseApi';
import type { Statistics, AdvancedStatistics } from '@/lib/api';

export type { Statistics, AdvancedStatistics };

export const statisticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStatistics: builder.query<Statistics, { startDate?: string; endDate?: string } | void>({
      query: (params) => ({
        url: '/admin/statistics',
        params: params || undefined,
      }),
      providesTags: ['Statistics'],
    }),
    getAdvancedStatistics: builder.query<AdvancedStatistics, { startDate: string; endDate: string }>({
      query: ({ startDate, endDate }) => ({
        url: '/admin/statistics/advanced',
        params: { startDate, endDate },
      }),
      providesTags: ['Statistics'],
    }),
    exportStatistics: builder.mutation<Blob, { format: 'csv' | 'pdf'; startDate?: string; endDate?: string }>({
      query: ({ format, startDate, endDate }) => ({
        url: '/admin/statistics/export',
        params: { format, startDate, endDate },
        responseHandler: (response) => response.blob(),
      }),
    }),
  }),
});

export const {
  useGetStatisticsQuery,
  useGetAdvancedStatisticsQuery,
  useExportStatisticsMutation,
} = statisticsApi;
