import { useState, useCallback, useRef } from 'react';

/**
 * Compression quality presets
 */
export type CompressionQuality = 'high' | 'medium' | 'low' | 'custom';

/**
 * Compression options
 */
export interface CompressionOptions {
  /** Target quality preset */
  quality?: CompressionQuality;
  /** Target width (maintains aspect ratio) */
  maxWidth?: number;
  /** Target height (maintains aspect ratio) */
  maxHeight?: number;
  /** Video bitrate in bps (e.g., 2_000_000 for 2Mbps) */
  videoBitrate?: number;
  /** Audio bitrate in bps (e.g., 128_000 for 128kbps) */
  audioBitrate?: number;
  /** Frame rate (default: 30) */
  frameRate?: number;
  /** Output format (default: webm, mp4 requires additional encoding) */
  outputFormat?: 'webm' | 'mp4';
}

/**
 * Compression result
 */
export interface CompressionResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  width: number;
  height: number;
  duration: number;
}

/**
 * Quality presets with their configurations
 */
const QUALITY_PRESETS: Record<CompressionQuality, Partial<CompressionOptions>> = {
  high: {
    maxWidth: 1920,
    maxHeight: 1080,
    videoBitrate: 5_000_000,
    audioBitrate: 192_000,
    frameRate: 30,
  },
  medium: {
    maxWidth: 1280,
    maxHeight: 720,
    videoBitrate: 2_500_000,
    audioBitrate: 128_000,
    frameRate: 30,
  },
  low: {
    maxWidth: 854,
    maxHeight: 480,
    videoBitrate: 1_000_000,
    audioBitrate: 96_000,
    frameRate: 24,
  },
  custom: {},
};

/**
 * Check if compression is supported in the browser
 */
export function isCompressionSupported(): boolean {
  return !!(
    typeof window !== 'undefined' &&
    window.MediaRecorder &&
    window.HTMLVideoElement &&
    window.HTMLCanvasElement &&
    (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ||
      MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ||
      MediaRecorder.isTypeSupported('video/webm'))
  );
}

/**
 * Get supported MIME type for recording
 */
function getSupportedMimeType(): string {
  const types = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];

  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }

  return 'video/webm';
}

/**
 * Calculate target dimensions maintaining aspect ratio
 */
function calculateDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  const aspectRatio = originalWidth / originalHeight;

  let width = originalWidth;
  let height = originalHeight;

  // Scale down if necessary
  if (width > maxWidth) {
    width = maxWidth;
    height = Math.round(width / aspectRatio);
  }

  if (height > maxHeight) {
    height = maxHeight;
    width = Math.round(height * aspectRatio);
  }

  // Ensure even dimensions (required for video encoding)
  width = Math.floor(width / 2) * 2;
  height = Math.floor(height / 2) * 2;

  return { width, height };
}

/**
 * Hook for client-side video compression
 */
export function useVideoCompression() {
  const [isCompressing, setIsCompressing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef(false);

  /**
   * Compress a video file
   */
  const compress = useCallback(
    async (
      file: File,
      options: CompressionOptions = {},
    ): Promise<CompressionResult | null> => {
      if (!isCompressionSupported()) {
        setError('Video compression is not supported in this browser');
        return null;
      }

      const quality = options.quality || 'medium';
      const preset = QUALITY_PRESETS[quality];
      const config = { ...preset, ...options };

      const maxWidth = config.maxWidth || 1280;
      const maxHeight = config.maxHeight || 720;
      const videoBitrate = config.videoBitrate || 2_500_000;
      const audioBitrate = config.audioBitrate || 128_000;
      const frameRate = config.frameRate || 30;

      setIsCompressing(true);
      setProgress(0);
      setError(null);
      abortRef.current = false;

      return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          setError('Failed to get canvas context');
          setIsCompressing(false);
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Create object URL for the video
        const videoUrl = URL.createObjectURL(file);
        video.src = videoUrl;
        video.muted = true;

        video.onloadedmetadata = async () => {
          try {
            const duration = video.duration;
            const { width, height } = calculateDimensions(
              video.videoWidth,
              video.videoHeight,
              maxWidth,
              maxHeight,
            );

            canvas.width = width;
            canvas.height = height;

            // Start playback to capture frames
            video.play();

            // Capture stream from canvas
            const canvasStream = canvas.captureStream(frameRate);

            // Get audio from original video
            const audioContext = new AudioContext();
            const source = audioContext.createMediaElementSource(video);
            const destination = audioContext.createMediaStreamDestination();
            source.connect(destination);
            source.connect(audioContext.destination); // Keep audio playing

            // Combine video and audio streams
            const combinedStream = new MediaStream([
              ...canvasStream.getVideoTracks(),
              ...destination.stream.getAudioTracks(),
            ]);

            // Create MediaRecorder
            const mimeType = getSupportedMimeType();
            const recorder = new MediaRecorder(combinedStream, {
              mimeType,
              videoBitsPerSecond: videoBitrate,
              audioBitsPerSecond: audioBitrate,
            });

            const chunks: Blob[] = [];

            recorder.ondataavailable = (e) => {
              if (e.data.size > 0) {
                chunks.push(e.data);
              }
            };

            recorder.onstop = () => {
              const blob = new Blob(chunks, { type: mimeType });
              const result: CompressionResult = {
                blob,
                originalSize: file.size,
                compressedSize: blob.size,
                compressionRatio: file.size / blob.size,
                width,
                height,
                duration,
              };

              // Cleanup
              URL.revokeObjectURL(videoUrl);
              audioContext.close();

              setIsCompressing(false);
              setProgress(100);
              resolve(result);
            };

            recorder.onerror = (e) => {
              setError('Recording failed');
              setIsCompressing(false);
              URL.revokeObjectURL(videoUrl);
              reject(new Error('Recording failed'));
            };

            // Start recording
            recorder.start(100); // Collect data every 100ms

            // Draw frames to canvas
            const drawFrame = () => {
              if (abortRef.current || video.ended || video.paused) {
                recorder.stop();
                return;
              }

              ctx.drawImage(video, 0, 0, width, height);
              setProgress((video.currentTime / duration) * 100);
              requestAnimationFrame(drawFrame);
            };

            drawFrame();

            // Stop when video ends
            video.onended = () => {
              recorder.stop();
            };
          } catch (err: any) {
            setError(err.message);
            setIsCompressing(false);
            URL.revokeObjectURL(videoUrl);
            reject(err);
          }
        };

        video.onerror = () => {
          setError('Failed to load video');
          setIsCompressing(false);
          URL.revokeObjectURL(videoUrl);
          reject(new Error('Failed to load video'));
        };
      });
    },
    [],
  );

  /**
   * Abort current compression
   */
  const abort = useCallback(() => {
    abortRef.current = true;
    setIsCompressing(false);
    setProgress(0);
  }, []);

  /**
   * Quick check if video needs compression
   */
  const needsCompression = useCallback(
    async (
      file: File,
      options: CompressionOptions = {},
    ): Promise<{
      shouldCompress: boolean;
      reason?: string;
      estimatedSize?: number;
    }> => {
      const quality = options.quality || 'medium';
      const preset = QUALITY_PRESETS[quality];
      const maxWidth = preset.maxWidth || 1280;
      const maxHeight = preset.maxHeight || 720;

      // Check file size (compress if > 50MB)
      const MAX_SIZE_WITHOUT_COMPRESSION = 50 * 1024 * 1024;
      if (file.size > MAX_SIZE_WITHOUT_COMPRESSION) {
        return {
          shouldCompress: true,
          reason: 'Fayl həcmi çox böyükdür',
          estimatedSize: Math.round(file.size * 0.4), // Estimate ~60% reduction
        };
      }

      // Check video dimensions
      return new Promise((resolve) => {
        const video = document.createElement('video');
        const url = URL.createObjectURL(file);
        video.src = url;

        video.onloadedmetadata = () => {
          URL.revokeObjectURL(url);

          if (video.videoWidth > maxWidth || video.videoHeight > maxHeight) {
            resolve({
              shouldCompress: true,
              reason: `Video həcmi ${video.videoWidth}x${video.videoHeight} - ${maxWidth}x${maxHeight} ölçüsünə kiçildiləcək`,
              estimatedSize: Math.round(file.size * 0.5),
            });
          } else {
            resolve({
              shouldCompress: false,
            });
          }
        };

        video.onerror = () => {
          URL.revokeObjectURL(url);
          resolve({ shouldCompress: false });
        };
      });
    },
    [],
  );

  return {
    compress,
    abort,
    needsCompression,
    isCompressing,
    progress,
    error,
    isSupported: isCompressionSupported(),
  };
}

export default useVideoCompression;
