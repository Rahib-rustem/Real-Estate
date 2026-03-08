import { baseApi } from './baseApi';
import type { User } from '@apartments/shared';

export interface BusinessApplication {
  id: string;
  userId?: string;
  user?: User;
  name: string;
  mobileNumber: string;
  email: string;
  serviceType: 'agency' | 'residential_complex';
  companyName: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  applicantNote?: string;
  applicantNoteAt?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type EntityStatus = 'draft' | 'pending_review' | 'active' | 'inactive' | 'suspended';

export const businessApplicationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBusinessApplications: builder.query<BusinessApplication[], string | void>({
      query: (status) => ({
        url: '/admin/business-applications',
        params: status ? { status } : undefined,
      }),
      providesTags: ['BusinessApplications'],
    }),
    getBusinessApplication: builder.query<BusinessApplication, string>({
      query: (id) => `/admin/business-applications/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'BusinessApplications', id }],
    }),
    getBusinessApplicationsPendingCount: builder.query<number, void>({
      query: () => '/admin/business-applications/pending-count',
      transformResponse: (response: { count: number }) => response?.count ?? 0,
      providesTags: ['BusinessApplications'],
    }),
    approveBusinessApplication: builder.mutation<BusinessApplication, { id: string; adminNotes?: string }>({
      query: ({ id, adminNotes }) => ({
        url: `/admin/business-applications/${id}/approve`,
        method: 'PATCH',
        body: { adminNotes },
      }),
      invalidatesTags: ['BusinessApplications'],
    }),
    rejectBusinessApplication: builder.mutation<BusinessApplication, { id: string; rejectReason: string }>({
      query: ({ id, rejectReason }) => ({
        url: `/admin/business-applications/${id}/reject`,
        method: 'PATCH',
        body: { rejectReason },
      }),
      invalidatesTags: ['BusinessApplications'],
    }),
    sendNoteToApplicant: builder.mutation<BusinessApplication, { id: string; note: string }>({
      query: ({ id, note }) => ({
        url: `/admin/business-applications/${id}/note`,
        method: 'PATCH',
        body: { note },
      }),
      invalidatesTags: ['BusinessApplications'],
    }),
    linkApplicationToEntity: builder.mutation<BusinessApplication, { applicationId: string; entityId: string }>({
      query: ({ applicationId, entityId }) => ({
        url: `/admin/business-applications/${applicationId}/link-entity`,
        method: 'POST',
        body: { entityId },
      }),
      invalidatesTags: ['BusinessApplications', 'Agencies', 'ResidentialComplexes'],
    }),
    getUnlinkedApplications: builder.query<BusinessApplication[], void>({
      query: () => '/admin/business-applications/unlinked',
      providesTags: ['BusinessApplications'],
    }),
    setEntityStatus: builder.mutation<
      void,
      { entityType: 'agency' | 'residential_complex'; entityId: string; status: EntityStatus }
    >({
      query: ({ entityType, entityId, status }) => ({
        url: `/admin/business-applications/entity/${entityType}/${entityId}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['BusinessApplications', 'Agencies', 'ResidentialComplexes'],
    }),
  }),
});

export const {
  useGetBusinessApplicationsQuery,
  useGetBusinessApplicationQuery,
  useGetBusinessApplicationsPendingCountQuery,
  useApproveBusinessApplicationMutation,
  useRejectBusinessApplicationMutation,
  useSendNoteToApplicantMutation,
  useLinkApplicationToEntityMutation,
  useGetUnlinkedApplicationsQuery,
  useSetEntityStatusMutation,
} = businessApplicationsApi;
