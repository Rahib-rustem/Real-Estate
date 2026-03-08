import { baseApi } from './baseApi';

// Types from lib/api
export interface TrialEntity {
  id: string;
  type: 'agency' | 'residential_complex';
  name: string;
  trialStatus: 'not_started' | 'active' | 'expired' | 'converted';
  trialStartAt: string | null;
  trialEndAt: string | null;
  daysRemaining: number | null;
  trialListingQuota: number;
  usedListings: number;
  hasActivePackage: boolean;
}

export interface TrialStats {
  totalTrials: number;
  activeTrials: number;
  expiredTrials: number;
  convertedTrials: number;
  notStartedTrials: number;
  conversionRate: number;
  avgTrialDuration: number;
  expiringIn3Days: number;
}

export const trialsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTrials: builder.query<
      { data: TrialEntity[]; total: number; page: number; limit: number },
      {
        type?: 'agency' | 'residential_complex';
        status?: 'not_started' | 'active' | 'expired' | 'converted';
        page?: number;
        limit?: number;
      } | void
    >({
      query: (filters) => ({
        url: '/admin/trials',
        params: filters || undefined,
      }),
      providesTags: ['Trials'],
    }),
    getTrialStatistics: builder.query<TrialStats, void>({
      query: () => '/admin/trials/stats',
      providesTags: ['Trials'],
    }),
    extendTrial: builder.mutation<
      unknown,
      {
        entityId: string;
        entityType: 'agency' | 'residential_complex';
        additionalDays: number;
        reason: string;
      }
    >({
      query: ({ entityId, entityType, additionalDays, reason }) => ({
        url: `/admin/trials/${entityId}/extend`,
        method: 'POST',
        body: { entityType, additionalDays, reason },
      }),
      invalidatesTags: ['Trials'],
    }),
    addTrialQuota: builder.mutation<
      unknown,
      {
        entityId: string;
        entityType: 'agency' | 'residential_complex';
        additionalQuota: number;
        reason: string;
      }
    >({
      query: ({ entityId, entityType, additionalQuota, reason }) => ({
        url: `/admin/trials/${entityId}/add-quota`,
        method: 'POST',
        body: { entityType, additionalQuota, reason },
      }),
      invalidatesTags: ['Trials'],
    }),
  }),
});

export const {
  useGetTrialsQuery,
  useGetTrialStatisticsQuery,
  useExtendTrialMutation,
  useAddTrialQuotaMutation,
} = trialsApi;
