import { useState, useEffect, useCallback, useRef } from 'react';
import { publicApiOrigin } from '@/config/public-urls';

/**
 * Video Processing Status
 */
export enum VideoProcessingStatus {
  PENDING = 'pending',
  UPLOADING = 'uploading',
  VALIDATING = 'validating',
  MODERATING = 'moderating',
  EDITING = 'editing',
  TRANSCODING = 'transcoding',
  GENERATING_HLS = 'generating_hls',
  GENERATING_THUMBNAILS = 'generating_thumbnails',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

/**
 * Video Processing Progress
 */
export interface VideoProcessingProgress {
  mediaId: string;
  listingId: string;
  status: VideoProcessingStatus;
  progress: number;
  currentStep: string;
  totalSteps: number;
  currentStepNumber: number;
  message?: string;
  error?: string;
  startedAt: string;
  updatedAt: string;
  estimatedTimeRemaining?: number;
}

interface UseVideoStatusOptions {
  /** Polling interval in milliseconds (default: 2000) */
  pollInterval?: number;
  /** Use SSE instead of polling (default: false) */
  useSSE?: boolean;
  /** Auto-start polling on mount (default: true) */
  autoStart?: boolean;
  /** Callback when processing completes */
  onComplete?: (progress: VideoProcessingProgress) => void;
  /** Callback when processing fails */
  onError?: (error: string) => void;
}

interface UseVideoStatusReturn {
  progress: VideoProcessingProgress | null;
  isLoading: boolean;
  error: string | null;
  isCompleted: boolean;
  isFailed: boolean;
  isProcessing: boolean;
  startPolling: () => void;
  stopPolling: () => void;
  refetch: () => Promise<void>;
}

const API_URL = publicApiOrigin();

/**
 * Hook for tracking video processing status
 */
export function useVideoStatus(
  mediaId: string | null,
  options: UseVideoStatusOptions = {},
): UseVideoStatusReturn {
  const {
    pollInterval = 2000,
    useSSE = false,
    autoStart = true,
    onComplete,
    onError,
  } = options;

  const [progress, setProgress] = useState<VideoProcessingProgress | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);

  // Keep callbacks up to date
  useEffect(() => {
    onCompleteRef.current = onComplete;
    onErrorRef.current = onError;
  }, [onComplete, onError]);

  // Fetch status once
  const fetchStatus = useCallback(async () => {
    if (!mediaId) return;

    try {
      setIsLoading(true);
      const response = await fetch(`${API_URL}/media/video/${mediaId}/status`);

      if (!response.ok) {
        if (response.status === 404) {
          // Status not found yet, video might still be uploading
          return;
        }
        throw new Error(`Failed to fetch status: ${response.statusText}`);
      }

      const data: VideoProcessingProgress = await response.json();
      setProgress(data);
      setError(null);

      // Handle completion
      if (data.status === VideoProcessingStatus.COMPLETED) {
        onCompleteRef.current?.(data);
      } else if (data.status === VideoProcessingStatus.FAILED) {
        onErrorRef.current?.(data.error || 'Video processing failed');
      }

      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [mediaId]);

  // Start polling
  const startPolling = useCallback(() => {
    if (!mediaId || isPolling) return;

    if (useSSE) {
      // Use Server-Sent Events
      const eventSource = new EventSource(
        `${API_URL}/media/video/${mediaId}/status/stream`,
      );

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.error) {
            setError(data.error);
            eventSource.close();
            return;
          }

          setProgress(data);
          setError(null);

          // Handle completion
          if (data.status === VideoProcessingStatus.COMPLETED) {
            onCompleteRef.current?.(data);
            eventSource.close();
          } else if (data.status === VideoProcessingStatus.FAILED) {
            onErrorRef.current?.(data.error || 'Video processing failed');
            eventSource.close();
          }
        } catch (err: any) {
          console.error('Failed to parse SSE data:', err);
        }
      };

      eventSource.onerror = () => {
        setError('Connection lost');
        eventSource.close();
        setIsPolling(false);
      };

      eventSourceRef.current = eventSource;
      setIsPolling(true);
    } else {
      // Use polling
      setIsPolling(true);

      // Fetch immediately
      fetchStatus();

      // Start interval
      pollIntervalRef.current = setInterval(async () => {
        const data = await fetchStatus();

        // Stop polling if completed or failed
        if (
          data?.status === VideoProcessingStatus.COMPLETED ||
          data?.status === VideoProcessingStatus.FAILED
        ) {
          stopPolling();
        }
      }, pollInterval);
    }
  }, [mediaId, isPolling, useSSE, pollInterval, fetchStatus]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setIsPolling(false);
  }, []);

  // Auto-start polling
  useEffect(() => {
    if (autoStart && mediaId) {
      startPolling();
    }

    return () => {
      stopPolling();
    };
  }, [mediaId, autoStart, startPolling, stopPolling]);

  // Computed states
  const isCompleted = progress?.status === VideoProcessingStatus.COMPLETED;
  const isFailed = progress?.status === VideoProcessingStatus.FAILED;
  const isProcessing =
    progress !== null &&
    progress.status !== VideoProcessingStatus.COMPLETED &&
    progress.status !== VideoProcessingStatus.FAILED;

  return {
    progress,
    isLoading,
    error,
    isCompleted,
    isFailed,
    isProcessing,
    startPolling,
    stopPolling,
    refetch: async () => {
      await fetchStatus();
    },
  };
}

/**
 * Hook for tracking multiple video statuses in a listing
 */
export function useListingVideoStatuses(
  listingId: string | null,
  options: Omit<UseVideoStatusOptions, 'useSSE'> = {},
): {
  statuses: VideoProcessingProgress[];
  isLoading: boolean;
  error: string | null;
  allCompleted: boolean;
  anyFailed: boolean;
  anyProcessing: boolean;
  refetch: () => Promise<void>;
} {
  const { pollInterval = 3000, autoStart = true, onComplete, onError } = options;

  const [statuses, setStatuses] = useState<VideoProcessingProgress[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onErrorRef.current = onError;
  }, [onComplete, onError]);

  const fetchStatuses = useCallback(async () => {
    if (!listingId) return;

    try {
      setIsLoading(true);
      const response = await fetch(
        `${API_URL}/media/listing/${listingId}/video-statuses`,
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch statuses: ${response.statusText}`);
      }

      const data: VideoProcessingProgress[] = await response.json();
      setStatuses(data);
      setError(null);

      // Check if all completed
      const allDone = data.every(
        (s) =>
          s.status === VideoProcessingStatus.COMPLETED ||
          s.status === VideoProcessingStatus.FAILED,
      );

      if (allDone && data.length > 0) {
        const failed = data.find((s) => s.status === VideoProcessingStatus.FAILED);
        if (failed) {
          onErrorRef.current?.(failed.error || 'Video processing failed');
        } else {
          onCompleteRef.current?.(data[0]);
        }
      }

      return data;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    if (!autoStart || !listingId) return;

    fetchStatuses();

    pollIntervalRef.current = setInterval(async () => {
      const data = await fetchStatuses();
      if (!data) return;

      const allDone = data.every(
        (s) =>
          s.status === VideoProcessingStatus.COMPLETED ||
          s.status === VideoProcessingStatus.FAILED,
      );

      if (allDone) {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
      }
    }, pollInterval);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [listingId, autoStart, pollInterval, fetchStatuses]);

  const allCompleted =
    statuses.length > 0 &&
    statuses.every((s) => s.status === VideoProcessingStatus.COMPLETED);

  const anyFailed = statuses.some((s) => s.status === VideoProcessingStatus.FAILED);

  const anyProcessing = statuses.some(
    (s) =>
      s.status !== VideoProcessingStatus.COMPLETED &&
      s.status !== VideoProcessingStatus.FAILED,
  );

  return {
    statuses,
    isLoading,
    error,
    allCompleted,
    anyFailed,
    anyProcessing,
    refetch: async () => {
      await fetchStatuses();
    },
  };
}

export default useVideoStatus;
