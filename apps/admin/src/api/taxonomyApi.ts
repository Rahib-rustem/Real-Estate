import { baseApi } from './baseApi';

export interface TaxonomyItem {
  id: string;
  name: string;
  key: string;
  status: 'active' | 'inactive';
  type?: 'amenities' | 'features';
}

export const taxonomyApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTaxonomyItems: builder.query<TaxonomyItem[], 'amenities' | 'features'>({
      query: (type) => ({
        url: '/admin/taxonomy/items',
        params: { type },
      }),
      transformResponse: (response: { items?: TaxonomyItem[] } | TaxonomyItem[]) =>
        Array.isArray(response) ? response : (response?.items || []),
      providesTags: ['Taxonomy'],
    }),
    createTaxonomyItem: builder.mutation<TaxonomyItem, { type: 'amenities' | 'features'; name: string; key: string; status: 'active' | 'inactive' }>({
      query: (payload) => ({
        url: '/admin/taxonomy/items',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Taxonomy'],
    }),
    updateTaxonomyItem: builder.mutation<TaxonomyItem, { id: string; payload: Partial<TaxonomyItem> }>({
      query: ({ id, payload }) => ({
        url: `/admin/taxonomy/items/${id}`,
        method: 'PUT',
        body: payload,
      }),
      invalidatesTags: ['Taxonomy'],
    }),
    deleteTaxonomyItem: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/taxonomy/items/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Taxonomy'],
    }),
  }),
});

export const {
  useGetTaxonomyItemsQuery,
  useCreateTaxonomyItemMutation,
  useUpdateTaxonomyItemMutation,
  useDeleteTaxonomyItemMutation,
} = taxonomyApi;
