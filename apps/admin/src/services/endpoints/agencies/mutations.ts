import type { Agency } from '@apartments/shared';

import type { AdminEndpointBuilder } from '@/services/rtk-types';

import type { CreateAgencyDto, UpdateAgencyDto } from './model';

export function agencyMutations(builder: AdminEndpointBuilder) {
  return {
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
  };
}
