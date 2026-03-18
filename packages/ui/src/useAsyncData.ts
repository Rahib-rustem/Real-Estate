import { useState, useCallback } from 'react';

export interface UseAsyncDataOptions<T> {
  initialData?: T | null;
  onError?: (error: unknown) => void;
}

export interface UseAsyncDataResult<T> {
  data: T | null;
  error: unknown;
  isLoading: boolean;
  isError: boolean;
  execute: (fn: () => Promise<T>) => Promise<T | null>;
  reset: () => void;
}

/**
 * Hook for async data loading with loading, error, and retry state.
 * Use for one-off fetches (e.g. form submit, action buttons).
 */
export function useAsyncData<T = unknown>(
  options: UseAsyncDataOptions<T> = {},
): UseAsyncDataResult<T> {
  const { initialData = null, onError } = options;
  const [data, setData] = useState<T | null>(initialData);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(false);

  const execute = useCallback(
    async (fn: () => Promise<T>): Promise<T | null> => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await fn();
        setData(result);
        setError(null);
        return result;
      } catch (err) {
        setError(err);
        setData(null);
        onError?.(err);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [onError],
  );

  const reset = useCallback(() => {
    setData(initialData);
    setError(null);
    setIsLoading(false);
  }, [initialData]);

  return {
    data,
    error,
    isLoading,
    isError: error != null,
    execute,
    reset,
  };
}
