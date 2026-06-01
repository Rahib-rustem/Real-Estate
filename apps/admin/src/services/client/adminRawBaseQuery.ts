import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { prepareAdminHeaders } from '@/services/interceptors/prepareAdminHeaders';

/**
 * Vanilla fetch-base-query instance (no global error handling).
 * Wrap with `@/services/interceptors/withUnauthorizedRedirect` at the slice.
 */
export const adminRawBaseQuery = fetchBaseQuery({
  baseUrl: '/api/v1',
  prepareHeaders: (headers) => prepareAdminHeaders(headers),
  timeout: 30000,
});
