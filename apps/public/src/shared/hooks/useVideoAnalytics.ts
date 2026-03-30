import { useCallback, useRef, useEffect } from 'react';

import { publicApiOrigin } from '@/config/public-urls';

const API_URL = publicApiOrigin();

/**
 * Video analytics tracking data
 */
interface VideoTrackingData {
  mediaId: string;
  listingId: string;
  sessionId: string;
  watchDuration: number;
  totalDuration: number;
  completionRate: number;
  qualityLevel?: string;
  bufferingEvents: number;
  seekEvents: number;
}

/**
 * Generate a unique session ID
 */
function generateSessionId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get or create session ID from storage
 */
function getSessionId(): string {
  if (typeof window === 'undefined') return generateSessionId();

  let sessionId = sessionStorage.getItem('video_session_id');
  if (!sessionId) {
    sessionId = generateSessionId();
    sessionStorage.setItem('video_session_id', sessionId);
  }
  return sessionId;
}

/**
 * Hook options
 */
interface UseVideoAnalyticsOptions {
  /** Media ID */
  mediaId: string;
  /** Listing ID */
  listingId: string;
  /** Total video duration in seconds */
  totalDuration: number;
  /** Tracking interval in ms (default: 30000 - every 30 seconds) */
  trackingInterval?: number;
  /** Disable tracking */
  disabled?: boolean;
}

/**
 * Hook for tracking video analytics
 *
 * Automatically tracks:
 * - Watch time
 * - Completion rate
 * - Quality changes
 * - Buffering events
 * - Seek events
 */
export function useVideoAnalytics(options: UseVideoAnalyticsOptions) {
  const {
    mediaId,
    listingId,
    totalDuration,
    trackingInterval = 30000,
    disabled = false,
  } = options;

  const sessionId = useRef(getSessionId());
  const watchTimeRef = useRef(0);
  const bufferingEventsRef = useRef(0);
  const seekEventsRef = useRef(0);
  const currentQualityRef = useRef<string | undefined>();
  const lastTrackTimeRef = useRef(0);
  const isPlayingRef = useRef(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Send tracking data to server
   */
  const sendTrackingData = useCallback(async () => {
    if (disabled || !mediaId || !listingId) return;

    const data: VideoTrackingData = {
      mediaId,
      listingId,
      sessionId: sessionId.current,
      watchDuration: watchTimeRef.current,
      totalDuration,
      completionRate: totalDuration > 0 ? (watchTimeRef.current / totalDuration) * 100 : 0,
      qualityLevel: currentQualityRef.current,
      bufferingEvents: bufferingEventsRef.current,
      seekEvents: seekEventsRef.current,
    };

    try {
      await fetch(`${API_URL}/media/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error('Failed to send video analytics:', error);
    }
  }, [disabled, mediaId, listingId, totalDuration]);

  /**
   * Track play event
   */
  const trackPlay = useCallback(() => {
    isPlayingRef.current = true;
    lastTrackTimeRef.current = Date.now();
  }, []);

  /**
   * Track pause event
   */
  const trackPause = useCallback(() => {
    if (isPlayingRef.current) {
      const elapsed = (Date.now() - lastTrackTimeRef.current) / 1000;
      watchTimeRef.current += elapsed;
      isPlayingRef.current = false;
    }
  }, []);

  /**
   * Track time update (call periodically)
   */
  const trackTimeUpdate = useCallback((currentTime: number) => {
    if (isPlayingRef.current) {
      const elapsed = (Date.now() - lastTrackTimeRef.current) / 1000;
      watchTimeRef.current += elapsed;
      lastTrackTimeRef.current = Date.now();
    }
  }, []);

  /**
   * Track seek event
   */
  const trackSeek = useCallback(() => {
    seekEventsRef.current += 1;
  }, []);

  /**
   * Track buffering event
   */
  const trackBuffering = useCallback(() => {
    bufferingEventsRef.current += 1;
  }, []);

  /**
   * Track quality change
   */
  const trackQualityChange = useCallback((quality: string) => {
    currentQualityRef.current = quality;
  }, []);

  /**
   * Track video end
   */
  const trackEnd = useCallback(() => {
    trackPause();
    sendTrackingData();
  }, [trackPause, sendTrackingData]);

  /**
   * Reset tracking (for new video)
   */
  const reset = useCallback(() => {
    watchTimeRef.current = 0;
    bufferingEventsRef.current = 0;
    seekEventsRef.current = 0;
    currentQualityRef.current = undefined;
    lastTrackTimeRef.current = 0;
    isPlayingRef.current = false;
  }, []);

  // Set up periodic tracking
  useEffect(() => {
    if (disabled) return;

    intervalRef.current = setInterval(() => {
      if (isPlayingRef.current && watchTimeRef.current > 0) {
        sendTrackingData();
      }
    }, trackingInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      // Send final tracking data on unmount
      if (watchTimeRef.current > 0) {
        sendTrackingData();
      }
    };
  }, [disabled, trackingInterval, sendTrackingData]);

  // Send data when page is about to unload
  useEffect(() => {
    if (disabled || typeof window === 'undefined') return;

    const handleBeforeUnload = () => {
      if (watchTimeRef.current > 0) {
        // Use sendBeacon for reliable tracking on page unload
        const data: VideoTrackingData = {
          mediaId,
          listingId,
          sessionId: sessionId.current,
          watchDuration: watchTimeRef.current,
          totalDuration,
          completionRate: totalDuration > 0 ? (watchTimeRef.current / totalDuration) * 100 : 0,
          qualityLevel: currentQualityRef.current,
          bufferingEvents: bufferingEventsRef.current,
          seekEvents: seekEventsRef.current,
        };

        navigator.sendBeacon(
          `${API_URL}/media/analytics/track`,
          JSON.stringify(data),
        );
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [disabled, mediaId, listingId, totalDuration]);

  return {
    trackPlay,
    trackPause,
    trackTimeUpdate,
    trackSeek,
    trackBuffering,
    trackQualityChange,
    trackEnd,
    reset,
    // Expose current stats for debugging
    getStats: () => ({
      watchDuration: watchTimeRef.current,
      bufferingEvents: bufferingEventsRef.current,
      seekEvents: seekEventsRef.current,
      quality: currentQualityRef.current,
    }),
  };
}

export default useVideoAnalytics;
