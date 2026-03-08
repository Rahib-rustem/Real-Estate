import { baseApi } from './baseApi';
import type { Agency, PaginatedResponse, User } from '@apartments/shared';

export interface CreateAgencyDto {
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
  isActive?: boolean;
}

export interface UpdateAgencyDto {
  name?: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
  isActive?: boolean;
}

export interface GetAgenciesParams {
  includeInactive?: boolean;
  page?: number;
  limit?: number;
  search?: string;
}

export const agenciesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAgencies: builder.query<PaginatedResponse<Agency>, GetAgenciesParams>({
      query: ({ includeInactive, page = 1, limit = 12, search } = {}) => ({
        url: '/admin/agencies',
        params: {
          ...(includeInactive ? { includeInactive: 'true' } : undefined),
          page: String(page),
          limit: String(limit),
          ...(search ? { search } : undefined),
        },
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: 'Agency' as const, id })),
              { type: 'Agencies', id: 'LIST' },
            ]
          : [{ type: 'Agencies', id: 'LIST' }],
    }),
    getAgency: builder.query<Agency, string>({
      query: (id) => `/admin/agencies/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Agency', id }],
    }),
    createAgency: builder.mutation<Agency, CreateAgencyDto>({
      query: (body) => ({
        url: '/admin/agencies',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Agencies', id: 'LIST' }],
    }),
    updateAgency: builder.mutation<Agency, { id: string; data: UpdateAgencyDto }>({
      query: ({ id, data }) => ({
        url: `/admin/agencies/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Agency', id },
        { type: 'Agencies', id: 'LIST' },
      ],
    }),
    deleteAgency: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/agencies/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Agency', id },
        { type: 'Agencies', id: 'LIST' },
      ],
    }),
    getAgencyMembers: builder.query<any[], string>({
      query: (agencyId) => `/admin/agencies/${agencyId}/members`,
      providesTags: (_result, _error, agencyId) => [
        { type: 'Agency', id: `${agencyId}-members` },
      ],
    }),
    addAgencyMember: builder.mutation<any, { agencyId: string; customerId: string }>({
      query: ({ agencyId, customerId }) => ({
        url: `/admin/agencies/${agencyId}/members/${customerId}`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { agencyId }) => [
        { type: 'Agency', id: agencyId },
        { type: 'Agency', id: `${agencyId}-members` },
        { type: 'Agencies', id: 'LIST' },
      ],
    }),
    removeAgencyMember: builder.mutation<void, { agencyId: string; customerId: string }>({
      query: ({ agencyId, customerId }) => ({
        url: `/admin/agencies/${agencyId}/members/${customerId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { agencyId }) => [
        { type: 'Agency', id: agencyId },
        { type: 'Agency', id: `${agencyId}-members` },
        { type: 'Agencies', id: 'LIST' },
      ],
    }),
    getAgencyPendingRequests: builder.query<any[], string>({
      query: (agencyId) => `/admin/agencies/${agencyId}/join-requests/pending`,
      providesTags: (_result, _error, agencyId) => [
        { type: 'Agency', id: `${agencyId}-requests` },
      ],
    }),
    sendJoinRequest: builder.mutation<
      any,
      { agencyId: string; customerId: string; message?: string }
    >({
      query: ({ agencyId, customerId, message }) => ({
        url: `/admin/agencies/${agencyId}/join-requests`,
        method: 'POST',
        body: { customerId, message },
      }),
      invalidatesTags: (_result, _error, { agencyId }) => [
        { type: 'Agency', id: agencyId },
        { type: 'Agency', id: `${agencyId}-requests` },
        { type: 'Agencies', id: 'LIST' },
      ],
    }),
    getAvailableAgents: builder.query<User[], void>({
      query: () => '/admin/agencies/agents/available',
    }),
    searchAgent: builder.query<User | null, string>({
      query: (mobileNumber) => ({
        url: '/admin/agencies/agents/search',
        params: { mobileNumber },
      }),
    }),
  }),
});

export const {
  useGetAgenciesQuery,
  useGetAgencyQuery,
  useCreateAgencyMutation,
  useUpdateAgencyMutation,
  useDeleteAgencyMutation,
  useGetAgencyMembersQuery,
  useAddAgencyMemberMutation,
  useRemoveAgencyMemberMutation,
  useGetAgencyPendingRequestsQuery,
  useSendJoinRequestMutation,
  useGetAvailableAgentsQuery,
  useLazySearchAgentQuery,
} = agenciesApi;
