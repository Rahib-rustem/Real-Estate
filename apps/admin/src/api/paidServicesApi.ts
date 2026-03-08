import { baseApi } from './baseApi';

export interface ServiceQuota {
  used: number;
  limit: number;
  unit: string;
  period: string;
}

export interface ServiceStatus {
  name: string;
  displayName: string;
  category: 'payment' | 'sms' | 'email' | 'moderation' | 'monitoring';
  status: 'online' | 'offline' | 'not_configured';
  responseTimeMs?: number;
  error?: string;
  quota?: ServiceQuota;
  details?: Record<string, string | number>;
  website: string;
  dashboardUrl: string;
  description: string;
  plan: string;
  monthlyCost: string;
  billingCycle: string;
  pricingTier: 'free' | 'freemium' | 'paid';
  isActiveProvider: boolean;
  contractStartDate?: string;
  nextPaymentDate?: string;
  apiKeyExpiry?: string;
  usageLimits?: string;
  notes?: string;
}

export interface PaidServicesResponse {
  services: ServiceStatus[];
  checkedAt: string;
}

export const paidServicesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPaidServices: builder.query<PaidServicesResponse, void>({
      query: () => '/admin/paid-services',
      providesTags: ['PaidServices'],
    }),
  }),
});

export const { useGetPaidServicesQuery } = paidServicesApi;
