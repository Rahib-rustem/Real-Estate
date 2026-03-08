import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api/v1',
  prepareHeaders: (headers) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    // Only set Content-Type for non-FormData (fetchBaseQuery handles FormData)
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return headers;
  },
  timeout: 30000,
});

const baseQueryWithAuth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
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

export const baseApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: baseQueryWithAuth,
  tagTypes: [
    'Agencies',
    'Agency',
    'Users',
    'ModerationQueue',
    'Notifications',
    'Statistics',
    'Settings',
    'Listings',
    'BusinessApplications',
    'Packages',
    'Promotions',
    'Transactions',
    'AuditLogs',
    'Taxonomy',
    'Locations',
    'Cities',
    'Districts',
    'Townships',
    'CMS',
    'ResidentialComplexes',
    'Newsletter',
    'SupportTickets',
    'Trials',
    'BackgroundMusic',
    'AdminUsers',
    'Roles',
    'Permissions',
    'PaidServices',
  ],
  endpoints: () => ({}),
});
