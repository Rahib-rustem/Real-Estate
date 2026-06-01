export { supportApi } from './support-api';
export { useGetSupportTicketsStatisticsQuery, useGetSupportTicketsPendingCountQuery, useGetAllTicketsQuery, useLazyGetAllTicketsQuery, useGetTicketByIdQuery, useCreateTicketMutation, useAssignTicketMutation, useUpdateTicketStatusMutation, useUpdateTicketPriorityMutation, useAddTicketMessageMutation, useGetTicketMessagesQuery, useLazyGetTicketMessagesQuery, useMarkTicketMessagesAsReadMutation, useGetAllTicketCategoriesQuery, useCreateTicketCategoryMutation, useUpdateTicketCategoryMutation, useDeleteTicketCategoryMutation, useGetAllResponseTemplatesQuery, useCreateResponseTemplateMutation, useUpdateResponseTemplateMutation, useDeleteResponseTemplateMutation, useUseResponseTemplateMutation } from './support-api';
export type {
  TicketCategory,
  SupportTicket,
  TicketMessage,
  ResponseTemplate,
  TicketStatistics,
} from './model';
