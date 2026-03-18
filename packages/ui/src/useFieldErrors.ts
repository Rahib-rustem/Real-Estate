import { useState, useCallback } from 'react';
import { parseFieldErrors, getApiErrorMessage, humanizeValidationMessage } from '@apartments/shared';

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

/** Compatible with ToastType: 'success' | 'error' | 'warning' | 'info' */
export type ShowToastFn = (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;

export function useFieldErrors(t?: TranslateFn) {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = useCallback((field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setFieldErrors({});
  }, []);

  const handleApiError = useCallback(
    (err: unknown, showToast: ShowToastFn, fallbackMsg: string) => {
      const parsed = parseFieldErrors(err);
      if (Object.keys(parsed).length > 0) {
        if (t) {
          const humanized: Record<string, string> = {};
          for (const [field, rawMsg] of Object.entries(parsed)) {
            humanized[field] = humanizeValidationMessage(rawMsg, t);
          }
          setFieldErrors(humanized);
        } else {
          setFieldErrors(parsed);
        }
      } else {
        showToast(getApiErrorMessage(err, fallbackMsg), 'error');
      }
    },
    [t]
  );

  return { fieldErrors, setFieldErrors, clearFieldError, clearAll, handleApiError };
}
