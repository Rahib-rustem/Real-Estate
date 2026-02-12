'use client';

import { useState, useCallback, useRef } from 'react';

/**
 * TUS Upload Status
 */
export type TusUploadStatus =
  | 'idle'
  | 'creating'
  | 'uploading'
  | 'paused'
  | 'processing'
  | 'completed'
  | 'error';

/**
 * TUS Upload State
 */
export interface TusUploadState {
  status: TusUploadStatus;
  progress: number; // 0-100
  bytesUploaded: number;
  bytesTotal: number;
  uploadId: string | null;
  mediaId: string | null;
  error: string | null;
  canResume: boolean;
}

/**
 * TUS Upload Options
 */
export interface TusUploadOptions {
  listingId: string;
  mediaType?: 'video' | 'image';
  chunkSize?: number; // Default 5MB
  onProgress?: (progress: number, bytesUploaded: number, bytesTotal: number) => void;
  onComplete?: (mediaId: string) => void;
  onError?: (error: string) => void;
}

const DEFAULT_CHUNK_SIZE = 5 * 1024 * 1024; // 5MB
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9002').replace(/\/api\/?.*$/, '') + '/api/v1';

/**
 * TUS Resumable Upload Hook
 *
 * Implements tus.io protocol for reliable large file uploads with:
 * - Chunked uploads (5MB default)
 * - Automatic resume on failure
 * - Progress tracking
 * - Pause/resume support
 */
export function useTusUpload(options: TusUploadOptions) {
  const {
    listingId,
    mediaType = 'video',
    chunkSize = DEFAULT_CHUNK_SIZE,
    onProgress,
    onComplete,
    onError,
  } = options;

  const [state, setState] = useState<TusUploadState>({
    status: 'idle',
    progress: 0,
    bytesUploaded: 0,
    bytesTotal: 0,
    uploadId: null,
    mediaId: null,
    error: null,
    canResume: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const isPausedRef = useRef(false);
  const fileRef = useRef<File | null>(null);

  /**
   * Get auth token from localStorage
   */
  const getAuthToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('accessToken');
  };

  /**
   * Encode metadata for TUS header
   */
  const encodeMetadata = (metadata: Record<string, string>): string => {
    return Object.entries(metadata)
      .map(([key, value]) => `${key} ${btoa(value)}`)
      .join(',');
  };

  /**
   * Create a new upload
   */
  const createUpload = async (file: File): Promise<{ uploadId: string; mediaId: string }> => {
    const token = getAuthToken();
    if (!token) throw new Error('Not authenticated');

    const metadata = encodeMetadata({
      listingId,
      mediaType,
      mimeType: file.type,
      filename: file.name,
    });

    const response = await fetch(`${API_BASE}/media/tus`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Tus-Resumable': '1.0.0',
        'Upload-Length': file.size.toString(),
        'Upload-Metadata': metadata,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Failed to create upload');
    }

    const data = await response.json();
    return { uploadId: data.uploadId, mediaId: data.mediaId };
  };

  /**
   * Get current upload offset from server
   */
  const getUploadOffset = async (uploadId: string): Promise<number> => {
    const token = getAuthToken();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE}/media/tus/${uploadId}`, {
      method: 'HEAD',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Tus-Resumable': '1.0.0',
      },
    });

    if (!response.ok) {
      if (response.status === 404) throw new Error('Upload not found');
      throw new Error('Failed to get upload status');
    }

    const offset = response.headers.get('Upload-Offset');
    return offset ? parseInt(offset, 10) : 0;
  };

  /**
   * Upload a chunk
   */
  const uploadChunk = async (
    uploadId: string,
    chunk: ArrayBuffer,
    offset: number,
    signal: AbortSignal,
  ): Promise<number> => {
    const token = getAuthToken();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_BASE}/media/tus/${uploadId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Tus-Resumable': '1.0.0',
        'Upload-Offset': offset.toString(),
        'Content-Type': 'application/offset+octet-stream',
      },
      body: chunk,
      signal,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Failed to upload chunk');
    }

    const newOffset = response.headers.get('Upload-Offset');
    return newOffset ? parseInt(newOffset, 10) : offset + chunk.byteLength;
  };

  /**
   * Start or resume upload
   */
  const upload = useCallback(async (file: File) => {
    fileRef.current = file;
    isPausedRef.current = false;
    abortControllerRef.current = new AbortController();

    try {
      setState(prev => ({
        ...prev,
        status: 'creating',
        error: null,
        bytesTotal: file.size,
      }));

      // Create upload or get existing offset
      let uploadId = state.uploadId;
      let mediaId = state.mediaId;
      let offset = 0;

      if (!uploadId) {
        const result = await createUpload(file);
        uploadId = result.uploadId;
        mediaId = result.mediaId;
        setState(prev => ({
          ...prev,
          uploadId,
          mediaId,
        }));
      } else {
        // Resume - get current offset
        offset = await getUploadOffset(uploadId);
      }

      setState(prev => ({
        ...prev,
        status: 'uploading',
        bytesUploaded: offset,
        progress: Math.round((offset / file.size) * 100),
        canResume: true,
      }));

      // Upload chunks
      while (offset < file.size) {
        if (isPausedRef.current) {
          setState(prev => ({ ...prev, status: 'paused' }));
          return;
        }

        const end = Math.min(offset + chunkSize, file.size);
        const chunk = await file.slice(offset, end).arrayBuffer();

        offset = await uploadChunk(
          uploadId!,
          chunk,
          offset,
          abortControllerRef.current!.signal,
        );

        const progress = Math.round((offset / file.size) * 100);
        setState(prev => ({
          ...prev,
          bytesUploaded: offset,
          progress,
        }));

        onProgress?.(progress, offset, file.size);
      }

      // Upload complete
      setState(prev => ({
        ...prev,
        status: 'processing',
        progress: 100,
        bytesUploaded: file.size,
      }));

      // Wait a moment then mark as completed
      setTimeout(() => {
        setState(prev => ({
          ...prev,
          status: 'completed',
          canResume: false,
        }));
        onComplete?.(mediaId!);
      }, 500);

    } catch (error: any) {
      if (error.name === 'AbortError') {
        setState(prev => ({ ...prev, status: 'paused' }));
        return;
      }

      const errorMessage = error.message || 'Upload failed';
      setState(prev => ({
        ...prev,
        status: 'error',
        error: errorMessage,
        canResume: prev.bytesUploaded > 0,
      }));
      onError?.(errorMessage);
    }
  }, [state.uploadId, state.mediaId, listingId, mediaType, chunkSize, onProgress, onComplete, onError]);

  /**
   * Pause upload
   */
  const pause = useCallback(() => {
    isPausedRef.current = true;
    abortControllerRef.current?.abort();
  }, []);

  /**
   * Resume upload
   */
  const resume = useCallback(() => {
    if (fileRef.current && state.uploadId) {
      upload(fileRef.current);
    }
  }, [upload, state.uploadId]);

  /**
   * Cancel upload
   */
  const cancel = useCallback(async () => {
    abortControllerRef.current?.abort();

    if (state.uploadId) {
      const token = getAuthToken();
      if (token) {
        try {
          await fetch(`${API_BASE}/media/tus/${state.uploadId}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Tus-Resumable': '1.0.0',
            },
          });
        } catch {
          // Ignore errors on cancel
        }
      }
    }

    setState({
      status: 'idle',
      progress: 0,
      bytesUploaded: 0,
      bytesTotal: 0,
      uploadId: null,
      mediaId: null,
      error: null,
      canResume: false,
    });

    fileRef.current = null;
  }, [state.uploadId]);

  /**
   * Reset state
   */
  const reset = useCallback(() => {
    setState({
      status: 'idle',
      progress: 0,
      bytesUploaded: 0,
      bytesTotal: 0,
      uploadId: null,
      mediaId: null,
      error: null,
      canResume: false,
    });
    fileRef.current = null;
  }, []);

  return {
    ...state,
    upload,
    pause,
    resume,
    cancel,
    reset,
  };
}

/**
 * Format bytes to human readable string
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(decimals)) + ' ' + sizes[i];
}

/**
 * Format upload speed
 */
export function formatSpeed(bytesPerSecond: number): string {
  return formatBytes(bytesPerSecond) + '/s';
}
