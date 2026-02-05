'use client';

import React from 'react';
import {
  useVideoStatus,
  VideoProcessingStatus as Status,
  VideoProcessingProgress,
} from '../../hooks/useVideoStatus';

interface VideoProcessingStatusProps {
  /** Media ID to track */
  mediaId: string | null;
  /** Show compact version */
  compact?: boolean;
  /** Custom class name */
  className?: string;
  /** Callback when processing completes */
  onComplete?: (progress: VideoProcessingProgress) => void;
  /** Callback when processing fails */
  onError?: (error: string) => void;
}

/**
 * Status step configuration
 */
const STEPS: { status: Status; label: string; icon: string }[] = [
  { status: Status.VALIDATING, label: 'Yoxlama', icon: '🔍' },
  { status: Status.MODERATING, label: 'Moderasiya', icon: '🛡️' },
  { status: Status.EDITING, label: 'Redaktə', icon: '✂️' },
  { status: Status.TRANSCODING, label: 'Kodlaşdırma', icon: '🔄' },
  { status: Status.GENERATING_HLS, label: 'HLS', icon: '📺' },
  { status: Status.GENERATING_THUMBNAILS, label: 'Önizləmə', icon: '🖼️' },
];

/**
 * Get status color
 */
function getStatusColor(status: Status): string {
  switch (status) {
    case Status.COMPLETED:
      return 'text-green-600';
    case Status.FAILED:
      return 'text-red-600';
    case Status.PENDING:
      return 'text-gray-400';
    default:
      return 'text-blue-600';
  }
}

/**
 * Get progress bar color
 */
function getProgressColor(status: Status): string {
  switch (status) {
    case Status.COMPLETED:
      return 'bg-green-500';
    case Status.FAILED:
      return 'bg-red-500';
    default:
      return 'bg-blue-500';
  }
}

/**
 * VideoProcessingStatus Component
 *
 * Displays real-time video processing progress with steps and progress bar.
 */
export function VideoProcessingStatus({
  mediaId,
  compact = false,
  className = '',
  onComplete,
  onError,
}: VideoProcessingStatusProps) {
  const { progress, isLoading, error, isCompleted, isFailed, isProcessing } =
    useVideoStatus(mediaId, {
      onComplete,
      onError,
    });

  // Don't render if no media ID
  if (!mediaId) {
    return null;
  }

  // Loading state
  if (isLoading && !progress) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
        <div className="h-2 bg-gray-200 rounded w-full"></div>
      </div>
    );
  }

  // Error state (connection error, not processing error)
  if (error && !progress) {
    return (
      <div className={`text-red-500 text-sm ${className}`}>
        Status yüklənə bilmədi: {error}
      </div>
    );
  }

  // No progress yet
  if (!progress) {
    return (
      <div className={`text-gray-400 text-sm ${className}`}>
        Video emal üçün gözləyir...
      </div>
    );
  }

  // Compact view
  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {isProcessing && (
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        )}
        {isCompleted && <span className="text-green-500">✓</span>}
        {isFailed && <span className="text-red-500">✗</span>}
        <span className={`text-sm ${getStatusColor(progress.status)}`}>
          {progress.currentStep}
        </span>
        <span className="text-gray-400 text-xs">{Math.round(progress.progress)}%</span>
      </div>
    );
  }

  // Full view
  return (
    <div className={`space-y-3 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isProcessing && (
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          )}
          {isCompleted && (
            <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
              <svg
                className="w-3 h-3 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
          )}
          {isFailed && (
            <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center">
              <svg
                className="w-3 h-3 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
          )}
          <span className={`font-medium ${getStatusColor(progress.status)}`}>
            {progress.currentStep}
          </span>
        </div>
        <span className="text-sm text-gray-500">
          {Math.round(progress.progress)}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${getProgressColor(progress.status)}`}
          style={{ width: `${progress.progress}%` }}
        />
      </div>

      {/* Steps */}
      <div className="flex justify-between text-xs">
        {STEPS.map((step, index) => {
          const stepIndex = STEPS.findIndex((s) => s.status === progress.status);
          const isActive = step.status === progress.status;
          const isPast = index < stepIndex;
          const isFuture = index > stepIndex;

          return (
            <div
              key={step.status}
              className={`flex flex-col items-center gap-1 ${
                isActive
                  ? 'text-blue-600'
                  : isPast
                    ? 'text-green-600'
                    : 'text-gray-400'
              }`}
            >
              <span className="text-lg">{step.icon}</span>
              <span className="hidden sm:block">{step.label}</span>
              {isActive && (
                <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
              )}
            </div>
          );
        })}
      </div>

      {/* Error message */}
      {progress.error && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-600">
          {progress.error}
        </div>
      )}

      {/* Additional info */}
      {progress.message && !progress.error && (
        <div className="text-xs text-gray-500">{progress.message}</div>
      )}
    </div>
  );
}

export default VideoProcessingStatus;
