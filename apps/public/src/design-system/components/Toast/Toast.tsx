import { useEffect, useState, createContext, useContext, useCallback, forwardRef, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';

/**
 * Toast Component
 *
 * A notification toast system with automatic dismissal and multiple variants.
 * Supports stacking multiple toasts and different positions.
 *
 * @example
 * // Using the hook
 * const { toast } = useToast();
 * toast({ title: 'Success!', variant: 'success' });
 *
 * @example
 * // Using the ToastProvider
 * <ToastProvider>
 *   <App />
 * </ToastProvider>
 */

const toastVariants = cva(
  [
    'relative flex items-start gap-3 p-4 rounded-lg shadow-lg',
    'border pointer-events-auto',
    'transform transition-all duration-300',
    'max-w-sm w-full',
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-white border-gray-200',
          'text-gray-900',
        ],
        success: [
          'bg-success-50 border-success-200',
          'text-success-800',
        ],
        error: [
          'bg-error-50 border-error-200',
          'text-error-800',
        ],
        warning: [
          'bg-warning-50 border-warning-200',
          'text-warning-800',
        ],
        info: [
          'bg-info-50 border-info-200',
          'text-info-800',
        ],
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface ToastProps extends VariantProps<typeof toastVariants> {
  /**
   * Unique ID for the toast
   */
  id: string;

  /**
   * Toast title
   */
  title: string;

  /**
   * Optional description
   */
  description?: string;

  /**
   * Duration in milliseconds before auto-dismiss
   * @default 5000
   */
  duration?: number;

  /**
   * Whether the toast can be manually dismissed
   * @default true
   */
  dismissible?: boolean;

  /**
   * Callback when toast is dismissed
   */
  onDismiss?: () => void;

  /**
   * Optional action button
   */
  action?: {
    label: string;
    onClick: () => void;
  };
}

// Toast Icons
const ToastIcons = {
  success: (
    <svg className="w-5 h-5 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
  error: (
    <svg className="w-5 h-5 text-error-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  warning: (
    <svg className="w-5 h-5 text-warning-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
  info: (
    <svg className="w-5 h-5 text-info-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  default: null,
};

/**
 * Single Toast Component
 */
export const Toast = forwardRef<HTMLDivElement, ToastProps & { onRemove: () => void }>(
  (
    {
      id,
      title,
      description,
      variant = 'default',
      duration = 5000,
      dismissible = true,
      onDismiss,
      onRemove,
      action,
    },
    ref
  ) => {
    const [isVisible, setIsVisible] = useState(false);

    const handleDismiss = useCallback(() => {
      setIsVisible(false);
      setTimeout(() => {
        onDismiss?.();
        onRemove();
      }, 300); // Wait for exit animation
    }, [onDismiss, onRemove]);

    useEffect(() => {
      // Trigger enter animation
      requestAnimationFrame(() => setIsVisible(true));

      // Auto-dismiss
      if (duration > 0) {
        const timer = setTimeout(() => {
          handleDismiss();
        }, duration);
        return () => clearTimeout(timer);
      }
    }, [duration, handleDismiss]);

    return (
      <div
        ref={ref}
        className={cn(
          toastVariants({ variant }),
          isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
        )}
        role="alert"
        aria-live="polite"
      >
        {variant && ToastIcons[variant] && (
          <div className="flex-shrink-0 mt-0.5">{ToastIcons[variant]}</div>
        )}

        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{title}</p>
          {description && (
            <p className="mt-1 text-sm opacity-80">{description}</p>
          )}
          {action && (
            <button
              onClick={action.onClick}
              className="mt-2 text-sm font-medium underline hover:no-underline"
            >
              {action.label}
            </button>
          )}
        </div>

        {dismissible && (
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 p-1 rounded hover:bg-black/5 transition-colors"
            aria-label="Dismiss"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    );
  }
);

Toast.displayName = 'Toast';

/**
 * Toast Container
 */
type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';

const positionClasses: Record<ToastPosition, string> = {
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
};

interface ToastContainerProps {
  toasts: ToastProps[];
  position?: ToastPosition;
  onRemove: (id: string) => void;
}

export const ToastContainer = ({
  toasts,
  position = 'top-right',
  onRemove,
}: ToastContainerProps) => {
  return (
    <div
      className={cn(
        'fixed z-[100] flex flex-col gap-2 pointer-events-none',
        positionClasses[position]
      )}
    >
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          {...toast}
          onRemove={() => onRemove(toast.id)}
        />
      ))}
    </div>
  );
};

ToastContainer.displayName = 'ToastContainer';

/**
 * Toast Context and Provider
 */
interface ToastContextValue {
  toasts: ToastProps[];
  toast: (props: Omit<ToastProps, 'id'>) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

interface ToastProviderProps {
  children: React.ReactNode;
  position?: ToastPosition;
  maxToasts?: number;
}

export const ToastProvider = ({
  children,
  position = 'top-right',
  maxToasts = 5,
}: ToastProviderProps) => {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const toast = useCallback(
    (props: Omit<ToastProps, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

      setToasts((prev) => {
        const newToasts = [...prev, { ...props, id }];
        // Limit number of toasts
        if (newToasts.length > maxToasts) {
          return newToasts.slice(-maxToasts);
        }
        return newToasts;
      });

      return id;
    },
    [maxToasts]
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss, dismissAll }}>
      {children}
      <ToastContainer toasts={toasts} position={position} onRemove={dismiss} />
    </ToastContext.Provider>
  );
};

ToastProvider.displayName = 'ToastProvider';
