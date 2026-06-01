import { baseApi } from '@/services/baseApi';
import type { PaidServicesResponse } from './model';

export const paidServicesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPaidServices: builder.query<PaidServicesResponse, void>({
      query: () => '/admin/paid-services',
      providesTags: ['PaidServices'],
    }),
  }),
});

export const { useGetPaidServicesQuery } = paidServicesApi;
