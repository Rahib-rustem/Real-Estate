import { useState, useCallback } from 'react';
import { parseFieldErrors, getApiErrorMessage, humanizeValidationMessage } from '../utils/apiError';
import type { ToastType } from '../components/Toast';

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export function useFieldErrors(t?: TranslateFn) {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = useCallback((field: string) => {
    setFieldErrors(prev => {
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
    (
      err: unknown,
      showToast: (msg: string, type: ToastType) => void,
      fallbackMsg: string,
    ) => {
      const parsed = parseFieldErrors(err);
      if (Object.keys(parsed).length > 0) {
        if (t) {
          // Humanize each raw message into a user-friendly localized string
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
    [t],
  );

  return { fieldErrors, setFieldErrors, clearFieldError, clearAll, handleApiError };
}
