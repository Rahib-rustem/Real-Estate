import { baseApi } from '@/services/baseApi';

export const mediaApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    uploadEntityImage: builder.mutation<{ url: string; mediaId: string }, File>({
      query: (file) => {
        const formData = new FormData();
        formData.append('file', file);
        return {
          url: '/media/entity/upload',
          method: 'POST',
          body: formData,
        };
      },
    }),
    importImageFromUrl: builder.mutation<{ url: string; mediaId: string }, string>({
      query: (url) => ({
        url: '/media/entity/import-from-url',
        method: 'POST',
        body: { url },
      }),
    }),
  }),
});

export const {
  useUploadEntityImageMutation,
  useImportImageFromUrlMutation,
} = mediaApi;
