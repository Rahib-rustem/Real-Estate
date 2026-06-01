import type {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';

import { adminRawBaseQuery } from '@/services/client/adminRawBaseQuery';

/**
 * Response-side handling aligned with axios interceptors:
 * normalize 401 → clear tokens + redirect away from authenticated routes.
 */
export const baseQueryWithUnauthorizedRedirect: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await adminRawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401) {
    if (
      window.location.pathname !== '/login' &&
      window.location.pathname !== '/register'
    ) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    }
  }
  return result;
};
