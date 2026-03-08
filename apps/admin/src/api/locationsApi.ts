import { baseApi } from './baseApi';
import type { City, District, Township } from '@/lib/api';

// City DTOs
export interface CreateCityDto {
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateCityDto {
  name?: string;
  latitude?: number;
  longitude?: number;
}

// District DTOs
export interface CreateDistrictDto {
  cityId: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateDistrictDto {
  name?: string;
  latitude?: number;
  longitude?: number;
}

// Township DTOs
export interface CreateTownshipDto {
  cityId?: string;
  districtId?: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateTownshipDto {
  name?: string;
  latitude?: number;
  longitude?: number;
  cityId?: string;
  districtId?: string;
}

export const locationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Cities
    getAllCities: builder.query<City[], void>({
      query: () => '/locations/cities',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Cities' as const, id })),
              { type: 'Locations', id: 'CITIES' },
            ]
          : [{ type: 'Locations', id: 'CITIES' }],
    }),
    getCityById: builder.query<City, string>({
      query: (cityId) => `/locations/cities/${cityId}`,
      providesTags: (_result, _error, id) => [{ type: 'Cities', id }],
    }),
    createCity: builder.mutation<City, CreateCityDto>({
      query: (body) => ({
        url: '/locations/admin/cities',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Locations', id: 'CITIES' },
        'Cities',
      ],
    }),
    updateCity: builder.mutation<City, { cityId: string; data: UpdateCityDto }>({
      query: ({ cityId, data }) => ({
        url: `/locations/admin/cities/${cityId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { cityId }) => [
        { type: 'Cities', id: cityId },
        { type: 'Locations', id: 'CITIES' },
      ],
    }),
    deleteCity: builder.mutation<void, string>({
      query: (cityId) => ({
        url: `/locations/admin/cities/${cityId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, cityId) => [
        { type: 'Cities', id: cityId },
        { type: 'Locations', id: 'CITIES' },
      ],
    }),

    // Districts
    getAllDistricts: builder.query<District[], void>({
      query: () => '/locations/districts',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Districts' as const, id })),
              { type: 'Locations', id: 'DISTRICTS' },
            ]
          : [{ type: 'Locations', id: 'DISTRICTS' }],
    }),
    getDistrictsByCity: builder.query<District[], string>({
      query: (cityId) => `/locations/cities/${cityId}/districts`,
      providesTags: (_result, _error, cityId) => [
        { type: 'Districts', id: `city-${cityId}` },
      ],
    }),
    getDistrictById: builder.query<District, string>({
      query: (districtId) => `/locations/districts/${districtId}`,
      providesTags: (_result, _error, id) => [{ type: 'Districts', id }],
    }),
    createDistrict: builder.mutation<District, CreateDistrictDto>({
      query: (body) => ({
        url: '/locations/admin/districts',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Locations', id: 'DISTRICTS' },
        'Districts',
      ],
    }),
    updateDistrict: builder.mutation<
      District,
      { districtId: string; data: UpdateDistrictDto }
    >({
      query: ({ districtId, data }) => ({
        url: `/locations/admin/districts/${districtId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { districtId }) => [
        { type: 'Districts', id: districtId },
        { type: 'Locations', id: 'DISTRICTS' },
      ],
    }),
    deleteDistrict: builder.mutation<void, string>({
      query: (districtId) => ({
        url: `/locations/admin/districts/${districtId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, districtId) => [
        { type: 'Districts', id: districtId },
        { type: 'Locations', id: 'DISTRICTS' },
      ],
    }),

    // Townships
    getTownshipsByDistrict: builder.query<Township[], string>({
      query: (districtId) =>
        `/locations/districts/${districtId}/townships`,
      providesTags: (_result, _error, districtId) => [
        { type: 'Townships', id: `district-${districtId}` },
      ],
    }),
    getAllTownships: builder.query<Township[], void>({
      query: () => '/locations/townships',
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Townships' as const, id })),
              { type: 'Locations', id: 'TOWNSHIPS' },
            ]
          : [{ type: 'Locations', id: 'TOWNSHIPS' }],
    }),
    getTownshipsByCity: builder.query<Township[], string>({
      query: (cityId) => `/locations/cities/${cityId}/townships`,
      providesTags: (_result, _error, cityId) => [
        { type: 'Townships', id: `city-${cityId}` },
      ],
    }),
    createTownship: builder.mutation<Township, CreateTownshipDto>({
      query: (body) => ({
        url: '/locations/admin/townships',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Locations', id: 'TOWNSHIPS' },
        'Townships',
      ],
    }),
    updateTownship: builder.mutation<
      Township,
      { townshipId: string; data: UpdateTownshipDto }
    >({
      query: ({ townshipId, data }) => ({
        url: `/locations/admin/townships/${townshipId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { townshipId }) => [
        { type: 'Townships', id: townshipId },
        { type: 'Locations', id: 'TOWNSHIPS' },
      ],
    }),
    deleteTownship: builder.mutation<void, string>({
      query: (townshipId) => ({
        url: `/locations/admin/townships/${townshipId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, townshipId) => [
        { type: 'Townships', id: townshipId },
        { type: 'Locations', id: 'TOWNSHIPS' },
      ],
    }),
  }),
});

export const {
  useGetAllCitiesQuery,
  useGetCityByIdQuery,
  useCreateCityMutation,
  useUpdateCityMutation,
  useDeleteCityMutation,
  useGetAllDistrictsQuery,
  useGetDistrictsByCityQuery,
  useGetDistrictByIdQuery,
  useCreateDistrictMutation,
  useUpdateDistrictMutation,
  useDeleteDistrictMutation,
  useGetTownshipsByDistrictQuery,
  useGetAllTownshipsQuery,
  useGetTownshipsByCityQuery,
  useCreateTownshipMutation,
  useUpdateTownshipMutation,
  useDeleteTownshipMutation,
} = locationsApi;
