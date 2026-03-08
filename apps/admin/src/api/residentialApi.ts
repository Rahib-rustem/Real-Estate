import { baseApi } from './baseApi';

// Types from lib/api
export interface ApartmentType {
  bedrooms: number;
  sizeMin?: number;
  sizeMax?: number;
  priceMin?: number;
  priceMax?: number;
  imageUrl?: string;
  bathrooms?: number;
  balcony?: number;
}

export interface FinancingOption {
  available: boolean;
  downPaymentPercent?: number;
  durationMonths?: number;
  interestRate?: number;
  description?: string;
}

export interface ResidentialComplex {
  id: string;
  name: string;
  nameAz?: string;
  nameRu?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  developerName?: string;
  developerDescription?: string;
  developerDescriptionAz?: string;
  developerDescriptionRu?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  locationDescription?: string;
  locationDescriptionAz?: string;
  locationDescriptionRu?: string;
  totalBuildings?: number;
  totalApartments?: number;
  totalFloors?: number;
  elevatorsPerBlock?: number;
  apartmentsPerFloor?: string;
  apartmentTypes?: ApartmentType[];
  finishType?: string;
  completionYear?: number;
  status?: 'active' | 'inactive' | 'upcoming' | 'completed';
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  financing?: FinancingOption;
  contactEmail?: string;
  contactPhone?: string;
  mainOfficeAddress?: string;
  salesOfficeAddress?: string;
  workingHours?: string;
  landmarkNearby?: string;
  isFeatured?: boolean;
  listingCount?: number;
  entityStatus?: string;
  ownerId?: string;
}

export interface CreateResidentialComplexDto {
  name: string;
  nameAz?: string;
  nameRu?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  developerName?: string;
  developerDescription?: string;
  developerDescriptionAz?: string;
  developerDescriptionRu?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  locationDescription?: string;
  locationDescriptionAz?: string;
  locationDescriptionRu?: string;
  totalBuildings?: number;
  totalApartments?: number;
  totalFloors?: number;
  elevatorsPerBlock?: number;
  apartmentsPerFloor?: string;
  apartmentTypes?: ApartmentType[];
  finishType?: string;
  completionYear?: number;
  status?: string;
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  financing?: FinancingOption;
  contactEmail?: string;
  contactPhone?: string;
  mainOfficeAddress?: string;
  salesOfficeAddress?: string;
  workingHours?: string;
  landmarkNearby?: string;
}

export type UpdateResidentialComplexDto = Partial<CreateResidentialComplexDto>;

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
