import { baseApi } from '@/services/baseApi';
import type { AuditLog } from '@apartments/shared';

export const auditApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAuditLogs: builder.query<
      { data: AuditLog[]; total: number; page: number; limit: number; totalPages: number },
      { entityType?: string; entityId?: string; limit?: number; page?: number } | void
    >({
      query: (params = {}) => ({
        url: '/admin/audit-logs',
        params: params || undefined,
      }),
      providesTags: ['AuditLogs'],
    }),
  }),
});

export const { useGetAuditLogsQuery } = auditApi;
