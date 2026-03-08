import { baseApi } from './baseApi';

export interface BackgroundMusicTrack {
  id: string;
  name: string;
  category: string;
  fileKey: string;
  fileUrl: string;
  durationSeconds: number | null;
  fileSizeBytes: number | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export const backgroundMusicApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBackgroundMusicTracks: builder.query<
      { items: BackgroundMusicTrack[]; total: number; page: number; limit: number },
      { page?: number; limit?: number; category?: string } | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.page) searchParams.set('page', String(params.page));
        if (params?.limit) searchParams.set('limit', String(params.limit));
        if (params?.category) searchParams.set('category', params.category);
        const qs = searchParams.toString();
        return { url: `/admin/background-music${qs ? `?${qs}` : ''}` };
      },
      providesTags: ['BackgroundMusic'],
    }),
    uploadBackgroundMusic: builder.mutation<
      BackgroundMusicTrack,
      { file: File; name: string; category: string }
    >({
      query: ({ file, name, category }) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('name', name);
        formData.append('category', category);
        return {
          url: '/admin/background-music/upload',
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: ['BackgroundMusic'],
    }),
    updateBackgroundMusic: builder.mutation<
      BackgroundMusicTrack,
      { id: string; data: { name?: string; category?: string } }
    >({
      query: ({ id, data }) => ({
        url: `/admin/background-music/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['BackgroundMusic'],
    }),
    toggleBackgroundMusic: builder.mutation<BackgroundMusicTrack, string>({
      query: (id) => ({
        url: `/admin/background-music/${id}/toggle`,
        method: 'PATCH',
      }),
      invalidatesTags: ['BackgroundMusic'],
    }),
    deleteBackgroundMusic: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/background-music/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['BackgroundMusic'],
    }),
    getBackgroundMusicImportInfo: builder.mutation<{ title: string; duration: number }, string>({
      query: (url) => ({
        url: '/admin/background-music/import/info',
        method: 'POST',
        body: { url },
      }),
    }),
    importBackgroundMusicFromUrl: builder.mutation<
      BackgroundMusicTrack,
      { url: string; name: string; category: string }
    >({
      query: ({ url, name, category }) => ({
        url: '/admin/background-music/import',
        method: 'POST',
        body: { url, name, category },
      }),
      invalidatesTags: ['BackgroundMusic'],
    }),
    getBackgroundMusicStreamBlob: builder.query<Blob, string>({
      query: (trackId) => ({
        url: `/admin/background-music/${trackId}/stream`,
        responseHandler: (response) => response.blob(),
      }),
    }),
  }),
});

export const {
  useGetBackgroundMusicTracksQuery,
  useLazyGetBackgroundMusicTracksQuery,
  useLazyGetBackgroundMusicStreamBlobQuery,
  useUploadBackgroundMusicMutation,
  useUpdateBackgroundMusicMutation,
  useToggleBackgroundMusicMutation,
  useDeleteBackgroundMusicMutation,
  useGetBackgroundMusicImportInfoMutation,
  useImportBackgroundMusicFromUrlMutation,
} = backgroundMusicApi;
