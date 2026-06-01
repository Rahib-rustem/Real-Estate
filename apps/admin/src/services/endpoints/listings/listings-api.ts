import { baseApi } from '@/services/baseApi';
import type {
  ListingResponse,
  ListingFilters,
  PaginatedResponse,
  CreateListingDto,
  UpdateListingDto,
} from '@apartments/shared';

export const listingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllListings: builder.query<PaginatedResponse<ListingResponse>, ListingFilters | void>({
      query: (filters) => ({
        url: '/listings',
        params: filters || undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: 'Listings' as const, id })),
              { type: 'Listings', id: 'LIST' },
            ]
          : [{ type: 'Listings', id: 'LIST' }],
    }),
    getListingById: builder.query<ListingResponse, string>({
      query: (id) => `/listings/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Listings', id }],
    }),
    createListing: builder.mutation<ListingResponse, CreateListingDto>({
      query: (data) => ({ url: '/listings', method: 'POST', body: data }),
      invalidatesTags: ['Listings', 'ModerationQueue'],
    }),
    updateListing: builder.mutation<ListingResponse, { id: string; data: UpdateListingDto }>({
      query: ({ id, data }) => ({ url: `/listings/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Listings', id }, { type: 'Listings', id: 'LIST' }, 'ModerationQueue'],
    }),
    deleteListing: builder.mutation<void, string>({
      query: (id) => ({ url: `/listings/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Listings', 'ModerationQueue'],
    }),
    bulkDeleteListings: builder.mutation<{ deleted: number }, string[]>({
      query: (ids) => ({ url: '/admin/listings/bulk-delete', method: 'POST', body: { ids } }),
      invalidatesTags: ['Listings', 'ModerationQueue'],
    }),
  }),
});

export const {
  useGetAllListingsQuery,
  useLazyGetAllListingsQuery,
  useGetListingByIdQuery,
  useCreateListingMutation,
  useUpdateListingMutation,
  useDeleteListingMutation,
  useBulkDeleteListingsMutation,
} = listingsApi;
