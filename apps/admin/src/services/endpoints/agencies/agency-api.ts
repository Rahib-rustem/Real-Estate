import { baseApi } from '@/services/baseApi';

import { agencyMutations } from './mutations';
import { agencyQueries } from './queries';

export const agenciesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    ...agencyQueries(builder),
    ...agencyMutations(builder),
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
