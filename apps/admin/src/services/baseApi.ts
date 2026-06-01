import { createApi } from '@reduxjs/toolkit/query/react';

import { baseQueryWithUnauthorizedRedirect } from '@/services/interceptors/withUnauthorizedRedirect';

export const baseApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: baseQueryWithUnauthorizedRedirect,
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
