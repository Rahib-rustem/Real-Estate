import type { baseApi } from '@/services/baseApi';

/** `builder` instance passed into `injectEndpoints({ endpoints: (builder) => … })`. */
export type AdminEndpointBuilder = Parameters<
  Parameters<(typeof baseApi)['injectEndpoints']>[0]['endpoints']
>[0];
