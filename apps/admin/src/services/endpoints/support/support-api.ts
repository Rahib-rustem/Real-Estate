import { baseApi } from '@/services/baseApi';
import type {
  TicketCategory,
  SupportTicket,
  TicketMessage,
  ResponseTemplate,
  TicketStatistics,
} from './model';

export const supportApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSupportTicketsStatistics: builder.query<TicketStatistics, void>({
      query: () => '/admin/support-tickets/statistics',
      providesTags: ['SupportTickets'],
    }),
    getSupportTicketsPendingCount: builder.query<number, void>({
      query: () => '/admin/support-tickets/statistics',
      transformResponse: (response: TicketStatistics) =>
        (response?.open ?? 0) + (response?.inProgress ?? 0),
      providesTags: ['SupportTickets'],
    }),
    getAllTickets: builder.query<
      { data: SupportTicket[]; total: number; page: number; limit: number; totalPages: number },
      {
        page?: number;
        limit?: number;
        status?: string;
        priority?: string;
        categoryId?: string;
        assignedToId?: string;
        customerId?: string;
        search?: string;
        slaBreached?: boolean;
      } | void
    >({
      query: (filters) => ({
        url: '/admin/support-tickets',
        params: filters || undefined,
      }),
      providesTags: ['SupportTickets'],
    }),
    getTicketById: builder.query<SupportTicket, string>({
      query: (ticketId) => `/admin/support-tickets/${ticketId}`,
      providesTags: (_result, _error, id) => [{ type: 'SupportTickets', id }],
    }),
    createTicket: builder.mutation<
      SupportTicket,
      {
        subject: string;
        customerId: string;
        categoryId: string;
        priority?: string;
        initialMessage: string;
      }
    >({
      query: (data) => ({ url: '/admin/support-tickets', method: 'POST', body: data }),
      invalidatesTags: ['SupportTickets'],
    }),
    assignTicket: builder.mutation<SupportTicket, string>({
      query: (ticketId) => ({
        url: `/admin/support-tickets/${ticketId}/assign`,
        method: 'PATCH',
        body: {},
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    updateTicketStatus: builder.mutation<SupportTicket, { ticketId: string; status: string }>({
      query: ({ ticketId, status }) => ({
        url: `/admin/support-tickets/${ticketId}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    updateTicketPriority: builder.mutation<SupportTicket, { ticketId: string; priority: string }>({
      query: ({ ticketId, priority }) => ({
        url: `/admin/support-tickets/${ticketId}/priority`,
        method: 'PATCH',
        body: { priority },
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    addTicketMessage: builder.mutation<
      TicketMessage,
      {
        ticketId: string;
        messageData: { message: string; attachments?: unknown[]; isInternal?: boolean };
      }
    >({
      query: ({ ticketId, messageData }) => ({
        url: `/admin/support-tickets/${ticketId}/messages`,
        method: 'POST',
        body: messageData,
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    getTicketMessages: builder.query<
      TicketMessage[],
      { ticketId: string; includeInternal?: boolean }
    >({
      query: ({ ticketId, includeInternal }) => ({
        url: `/admin/support-tickets/${ticketId}/messages`,
        params: { includeInternal },
      }),
      providesTags: (_result, _error, { ticketId }) => [
        { type: 'SupportTickets', id: ticketId },
      ],
    }),
    markTicketMessagesAsRead: builder.mutation<void, string>({
      query: (ticketId) => ({
        url: `/admin/support-tickets/${ticketId}/messages/mark-read`,
        method: 'PATCH',
        body: {},
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    getAllTicketCategories: builder.query<TicketCategory[], void>({
      query: () => '/admin/support-tickets/categories/all',
      providesTags: ['SupportTickets'],
    }),
    createTicketCategory: builder.mutation<
      TicketCategory,
      { name: string; slug: string; description?: string; color?: string }
    >({
      query: (data) => ({
        url: '/admin/support-tickets/categories',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    updateTicketCategory: builder.mutation<
      TicketCategory,
      { categoryId: string; updateData: Record<string, unknown> }
    >({
      query: ({ categoryId, updateData }) => ({
        url: `/admin/support-tickets/categories/${categoryId}`,
        method: 'PATCH',
        body: updateData,
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    deleteTicketCategory: builder.mutation<void, string>({
      query: (categoryId) => ({
        url: `/admin/support-tickets/categories/${categoryId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    getAllResponseTemplates: builder.query<ResponseTemplate[], string | void>({
      query: (categoryId) => ({
        url: '/admin/support-tickets/templates/all',
        params: categoryId ? { categoryId } : undefined,
      }),
      providesTags: ['SupportTickets'],
    }),
    createResponseTemplate: builder.mutation<
      ResponseTemplate,
      { name: string; slug: string; content: string; categoryId?: string }
    >({
      query: (data) => ({
        url: '/admin/support-tickets/templates',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    updateResponseTemplate: builder.mutation<
      ResponseTemplate,
      { templateId: string; updateData: Record<string, unknown> }
    >({
      query: ({ templateId, updateData }) => ({
        url: `/admin/support-tickets/templates/${templateId}`,
        method: 'PATCH',
        body: updateData,
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    deleteResponseTemplate: builder.mutation<void, string>({
      query: (templateId) => ({
        url: `/admin/support-tickets/templates/${templateId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['SupportTickets'],
    }),
    useResponseTemplate: builder.mutation<ResponseTemplate, string>({
      query: (templateId) => ({
        url: `/admin/support-tickets/templates/${templateId}/use`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: ['SupportTickets'],
    }),
  }),
});

export const {
  useGetSupportTicketsStatisticsQuery,
  useGetSupportTicketsPendingCountQuery,
  useGetAllTicketsQuery,
  useLazyGetAllTicketsQuery,
  useGetTicketByIdQuery,
  useCreateTicketMutation,
  useAssignTicketMutation,
  useUpdateTicketStatusMutation,
  useUpdateTicketPriorityMutation,
  useAddTicketMessageMutation,
  useGetTicketMessagesQuery,
  useLazyGetTicketMessagesQuery,
  useMarkTicketMessagesAsReadMutation,
  useGetAllTicketCategoriesQuery,
  useCreateTicketCategoryMutation,
  useUpdateTicketCategoryMutation,
  useDeleteTicketCategoryMutation,
  useGetAllResponseTemplatesQuery,
  useCreateResponseTemplateMutation,
  useUpdateResponseTemplateMutation,
  useDeleteResponseTemplateMutation,
  useUseResponseTemplateMutation,
} = supportApi;
