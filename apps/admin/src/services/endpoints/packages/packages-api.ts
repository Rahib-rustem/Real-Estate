import { baseApi } from '@/services/baseApi';
import type {
  Package,
  UserPackage,
  CreatePackageDto,
  UpdatePackageDto,
  ServiceBalance,
  ListingBalance,
  BalanceAdjustment,
} from './model';

export const packagesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPendingUserPackagesCount: builder.query<number, void>({
      query: () => '/admin/packages/user-packages/pending-count',
      transformResponse: (response: { count: number }) => response?.count ?? 0,
      providesTags: ['Packages'],
    }),
    getPackages: builder.query<
      Package[],
      { type?: 'residential_complex' | 'agency' | 'individual_agent' } | void
    >({
      query: (arg) => ({
        url: '/admin/packages',
        params: arg?.type ? { type: arg.type } : undefined,
      }),
      providesTags: ['Packages'],
    }),
    getUserPackages: builder.query<
      UserPackage[],
      { userId?: string; entityType?: 'residential_complex' | 'agency' | 'individual_agent'; entityId?: string } | void
    >({
      query: (filters) => ({
        url: '/admin/packages/user-packages',
        params: filters || undefined,
      }),
      providesTags: ['Packages'],
    }),
    activatePackage: builder.mutation<UserPackage, string>({
      query: (id) => ({
        url: `/admin/packages/user-packages/${id}/activate`,
        method: 'POST',
      }),
      invalidatesTags: ['Packages'],
    }),
    createPackage: builder.mutation<Package, CreatePackageDto>({
      query: (data) => ({ url: '/admin/packages', method: 'POST', body: data }),
      invalidatesTags: ['Packages'],
    }),
    updatePackage: builder.mutation<Package, { id: string; data: UpdatePackageDto }>({
      query: ({ id, data }) => ({ url: `/admin/packages/${id}`, method: 'PUT', body: data }),
      invalidatesTags: ['Packages'],
    }),
    deactivatePackage: builder.mutation<void, string>({
      query: (id) => ({ url: `/admin/packages/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Packages'],
    }),
    initializePackages: builder.mutation<{ message: string }, void>({
      query: () => ({ url: '/admin/packages/initialize', method: 'POST' }),
      invalidatesTags: ['Packages'],
    }),
    getServiceBalances: builder.query<
      ServiceBalance[],
      { userId?: string; entityType?: string; entityId?: string } | void
    >({
      query: (filters) => ({
        url: '/admin/balances/service',
        params: filters || undefined,
      }),
      transformResponse: (response: { data?: ServiceBalance[]; total?: number }) =>
        response?.data || [],
      providesTags: ['Packages'],
    }),
    getListingBalances: builder.query<ListingBalance[], string | void>({
      query: (agencyId) => ({
        url: '/admin/balances/listing',
        params: agencyId ? { agencyId } : undefined,
      }),
      transformResponse: (response: { data?: ListingBalance[]; total?: number }) =>
        response?.data || [],
      providesTags: ['Packages'],
    }),
    getBalanceAdjustments: builder.query<
      { data: BalanceAdjustment[]; total: number },
      { userId?: string; balanceType?: 'service' | 'listing'; page?: number; limit?: number } | void
    >({
      query: (filters) => ({
        url: '/admin/balances/adjustments',
        params: filters || undefined,
      }),
      providesTags: ['Packages'],
    }),
    adjustServiceBalance: builder.mutation<
      BalanceAdjustment,
      { userId: string; entityType: string; entityId: string; amount: number; reason: string }
    >({
      query: (data) => ({ url: '/admin/balances/service/adjust', method: 'POST', body: data }),
      invalidatesTags: ['Packages'],
    }),
    adjustListingBalance: builder.mutation<
      BalanceAdjustment,
      { agencyId: string; amount: number; reason: string }
    >({
      query: (data) => ({ url: '/admin/balances/listing/adjust', method: 'POST', body: data }),
      invalidatesTags: ['Packages'],
    }),
  }),
});

export const {
  useGetPendingUserPackagesCountQuery,
  useGetPackagesQuery,
  useGetUserPackagesQuery,
  useActivatePackageMutation,
  useCreatePackageMutation,
  useUpdatePackageMutation,
  useDeactivatePackageMutation,
  useInitializePackagesMutation,
  useGetServiceBalancesQuery,
  useGetListingBalancesQuery,
  useGetBalanceAdjustmentsQuery,
  useAdjustServiceBalanceMutation,
  useAdjustListingBalanceMutation,
} = packagesApi;
