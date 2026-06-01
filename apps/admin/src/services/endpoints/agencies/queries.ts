import type { Agency, PaginatedResponse, User } from '@apartments/shared';

import type { AdminEndpointBuilder } from '@/services/rtk-types';

import type { GetAgenciesParams } from './model';

export function agencyQueries(builder: AdminEndpointBuilder) {
  return {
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
    getAgencyMembers: builder.query<any[], string>({
      query: (agencyId) => `/admin/agencies/${agencyId}/members`,
      providesTags: (_result, _error, agencyId) => [
        { type: 'Agency', id: `${agencyId}-members` },
      ],
    }),
    getAgencyPendingRequests: builder.query<any[], string>({
      query: (agencyId) => `/admin/agencies/${agencyId}/join-requests/pending`,
      providesTags: (_result, _error, agencyId) => [
        { type: 'Agency', id: `${agencyId}-requests` },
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
  };
}
