import { baseApi } from '@/services/baseApi';
import type { ResidentialComplex, CreateResidentialComplexDto, UpdateResidentialComplexDto } from './model';

export const residentialApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getResidentialComplexes: builder.query<
      ResidentialComplex[],
      { includeInactive?: boolean } | void
    >({
      query: (params) => ({
        url: '/admin/residential-complexes',
        params: params || undefined,
      }),
      providesTags: ['ResidentialComplexes'],
    }),
    getResidentialComplex: builder.query<ResidentialComplex, string>({
      query: (id) => `/admin/residential-complexes/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'ResidentialComplexes', id }],
    }),
    createResidentialComplex: builder.mutation<
      ResidentialComplex,
      CreateResidentialComplexDto
    >({
      query: (data) => ({
        url: '/admin/residential-complexes',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['ResidentialComplexes'],
    }),
    updateResidentialComplex: builder.mutation<
      ResidentialComplex,
      { id: string; data: UpdateResidentialComplexDto }
    >({
      query: ({ id, data }) => ({
        url: `/admin/residential-complexes/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['ResidentialComplexes'],
    }),
    deleteResidentialComplex: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/residential-complexes/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['ResidentialComplexes'],
    }),
    toggleComplexFeatured: builder.mutation<ResidentialComplex, string>({
      query: (id) => ({
        url: `/admin/residential-complexes/${id}/feature`,
        method: 'PATCH',
        body: {},
      }),
      invalidatesTags: ['ResidentialComplexes'],
    }),
    updateComplexStatus: builder.mutation<
      ResidentialComplex,
      { id: string; status: string }
    >({
      query: ({ id, status }) => ({
        url: `/admin/residential-complexes/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['ResidentialComplexes'],
    }),
  }),
});

export const {
  useGetResidentialComplexesQuery,
  useGetResidentialComplexQuery,
  useCreateResidentialComplexMutation,
  useUpdateResidentialComplexMutation,
  useDeleteResidentialComplexMutation,
  useToggleComplexFeaturedMutation,
  useUpdateComplexStatusMutation,
} = residentialApi;
