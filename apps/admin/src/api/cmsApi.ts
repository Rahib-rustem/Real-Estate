import { baseApi } from './baseApi';
import type {
  CMSPage,
  Banner,
  EmailTemplate,
  SMSTemplate,
} from '@/lib/api';

// Paginated response type used by CMS endpoints
export interface CMSPaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// CMS Pages filters
export interface CMSPagesFilters {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

// Banners filters
export interface BannersFilters {
  page?: number;
  limit?: number;
  status?: string;
  position?: string;
}

// Email Templates filters
export interface EmailTemplatesFilters {
  page?: number;
  limit?: number;
  type?: string;
  isActive?: boolean;
}

// SMS Templates filters
export interface SMSTemplatesFilters {
  page?: number;
  limit?: number;
  type?: string;
  isActive?: boolean;
}

export const cmsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // CMS Pages
    getAllCMSPages: builder.query<
      CMSPaginatedResponse<CMSPage>,
      CMSPagesFilters | void
    >({
      query: (filters) => ({
        url: '/admin/cms/pages',
        params: filters ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: 'CMS' as const, id })),
              { type: 'CMS', id: 'PAGES' },
            ]
          : [{ type: 'CMS', id: 'PAGES' }],
    }),
    getCMSPageById: builder.query<CMSPage, string>({
      query: (id) => `/admin/cms/pages/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'CMS', id }],
    }),
    createCMSPage: builder.mutation<CMSPage, Partial<CMSPage>>({
      query: (body) => ({
        url: '/admin/cms/pages',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'CMS', id: 'PAGES' }],
    }),
    updateCMSPage: builder.mutation<
      CMSPage,
      { id: string; updateData: Partial<CMSPage> }
    >({
      query: ({ id, updateData }) => ({
        url: `/admin/cms/pages/${id}`,
        method: 'PATCH',
        body: updateData,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'CMS', id }],
    }),
    deleteCMSPage: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/cms/pages/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'CMS', id },
        { type: 'CMS', id: 'PAGES' },
      ],
    }),

    // Banners
    getAllBanners: builder.query<
      CMSPaginatedResponse<Banner>,
      BannersFilters | void
    >({
      query: (filters) => ({
        url: '/admin/cms/banners',
        params: filters ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: 'CMS' as const, id })),
              { type: 'CMS', id: 'BANNERS' },
            ]
          : [{ type: 'CMS', id: 'BANNERS' }],
    }),
    getBannerById: builder.query<Banner, string>({
      query: (id) => `/admin/cms/banners/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'CMS', id }],
    }),
    createBanner: builder.mutation<Banner, Partial<Banner>>({
      query: (body) => ({
        url: '/admin/cms/banners',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'CMS', id: 'BANNERS' }],
    }),
    updateBanner: builder.mutation<
      Banner,
      { id: string; updateData: Partial<Banner> }
    >({
      query: ({ id, updateData }) => ({
        url: `/admin/cms/banners/${id}`,
        method: 'PATCH',
        body: updateData,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'CMS', id }],
    }),
    deleteBanner: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/cms/banners/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'CMS', id },
        { type: 'CMS', id: 'BANNERS' },
      ],
    }),

    // Email Templates
    getAllEmailTemplates: builder.query<
      CMSPaginatedResponse<EmailTemplate>,
      EmailTemplatesFilters | void
    >({
      query: (filters) => ({
        url: '/admin/cms/email-templates',
        params: filters ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: 'CMS' as const, id })),
              { type: 'CMS', id: 'EMAIL_TEMPLATES' },
            ]
          : [{ type: 'CMS', id: 'EMAIL_TEMPLATES' }],
    }),
    getEmailTemplateById: builder.query<EmailTemplate, string>({
      query: (id) => `/admin/cms/email-templates/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'CMS', id }],
    }),
    createEmailTemplate: builder.mutation<
      EmailTemplate,
      Partial<EmailTemplate>
    >({
      query: (body) => ({
        url: '/admin/cms/email-templates',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'CMS', id: 'EMAIL_TEMPLATES' }],
    }),
    updateEmailTemplate: builder.mutation<
      EmailTemplate,
      { id: string; updateData: Partial<EmailTemplate> }
    >({
      query: ({ id, updateData }) => ({
        url: `/admin/cms/email-templates/${id}`,
        method: 'PATCH',
        body: updateData,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'CMS', id }],
    }),
    deleteEmailTemplate: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/cms/email-templates/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'CMS', id },
        { type: 'CMS', id: 'EMAIL_TEMPLATES' },
      ],
    }),

    // SMS Templates
    getAllSMSTemplates: builder.query<
      CMSPaginatedResponse<SMSTemplate>,
      SMSTemplatesFilters | void
    >({
      query: (filters) => ({
        url: '/admin/cms/sms-templates',
        params: filters ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: 'CMS' as const, id })),
              { type: 'CMS', id: 'SMS_TEMPLATES' },
            ]
          : [{ type: 'CMS', id: 'SMS_TEMPLATES' }],
    }),
    getSMSTemplateById: builder.query<SMSTemplate, string>({
      query: (id) => `/admin/cms/sms-templates/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'CMS', id }],
    }),
    createSMSTemplate: builder.mutation<SMSTemplate, Partial<SMSTemplate>>({
      query: (body) => ({
        url: '/admin/cms/sms-templates',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'CMS', id: 'SMS_TEMPLATES' }],
    }),
    updateSMSTemplate: builder.mutation<
      SMSTemplate,
      { id: string; updateData: Partial<SMSTemplate> }
    >({
      query: ({ id, updateData }) => ({
        url: `/admin/cms/sms-templates/${id}`,
        method: 'PATCH',
        body: updateData,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'CMS', id }],
    }),
    deleteSMSTemplate: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/cms/sms-templates/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'CMS', id },
        { type: 'CMS', id: 'SMS_TEMPLATES' },
      ],
    }),
  }),
});

export const {
  useGetAllCMSPagesQuery,
  useGetCMSPageByIdQuery,
  useCreateCMSPageMutation,
  useUpdateCMSPageMutation,
  useDeleteCMSPageMutation,
  useGetAllBannersQuery,
  useGetBannerByIdQuery,
  useCreateBannerMutation,
  useUpdateBannerMutation,
  useDeleteBannerMutation,
  useGetAllEmailTemplatesQuery,
  useGetEmailTemplateByIdQuery,
  useCreateEmailTemplateMutation,
  useUpdateEmailTemplateMutation,
  useDeleteEmailTemplateMutation,
  useGetAllSMSTemplatesQuery,
  useGetSMSTemplateByIdQuery,
  useCreateSMSTemplateMutation,
  useUpdateSMSTemplateMutation,
  useDeleteSMSTemplateMutation,
} = cmsApi;
