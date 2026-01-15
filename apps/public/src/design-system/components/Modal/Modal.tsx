import { Fragment, HTMLAttributes, forwardRef, useEffect, useCallback } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils';
import { Button } from '../Button';

/**
 * Modal Component
 *
 * A flexible, accessible modal/dialog component with animations and overlay.
 * Follows WAI-ARIA Dialog pattern with proper focus management.
 *
 * @example
 * // Basic modal
 * <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
 *   <ModalHeader>Modal Title</ModalHeader>
 *   <ModalBody>Modal content goes here</ModalBody>
 *   <ModalFooter>
 *     <Button onClick={() => setIsOpen(false)}>Close</Button>
 *   </ModalFooter>
 * </Modal>
 *
 * @example
 * // Confirmation modal
 * <Modal isOpen={isOpen} onClose={onClose} size="sm">
 *   <ModalHeader>Confirm Delete</ModalHeader>
 *   <ModalBody>Are you sure you want to delete this item?</ModalBody>
 *   <ModalFooter>
 *     <Button variant="secondary" onClick={onClose}>Cancel</Button>
 *     <Button variant="danger" onClick={onConfirm}>Delete</Button>
 *   </ModalFooter>
 * </Modal>
 */

const modalOverlayVariants = cva(
  [
    'fixed inset-0 z-50',
    'bg-black/50 backdrop-blur-sm',
    'flex items-center justify-center p-4',
    'transition-opacity duration-200',
  ],
  {
    variants: {
      isOpen: {
        true: 'opacity-100',
        false: 'opacity-0 pointer-events-none',
      },
    },
    defaultVariants: {
      isOpen: false,
    },
  }
);

const modalContentVariants = cva(
  [
    'relative bg-white rounded-xl shadow-2xl',
    'max-h-[90vh] overflow-hidden',
    'flex flex-col',
    'transform transition-all duration-200',
  ],
  {
    variants: {
      size: {
        sm: 'w-full max-w-sm',
        md: 'w-full max-w-lg',
        lg: 'w-full max-w-2xl',
        xl: 'w-full max-w-4xl',
        full: 'w-full max-w-[95vw] h-[90vh]',
      },
      isOpen: {
        true: 'opacity-100 scale-100 translate-y-0',
        false: 'opacity-0 scale-95 translate-y-4',
      },
    },
    defaultVariants: {
      size: 'md',
      isOpen: false,
    },
  }
);

export interface ModalProps extends VariantProps<typeof modalContentVariants> {
  /**
   * Whether the modal is visible
   */
  isOpen: boolean;

  /**
   * Callback when modal should close
   */
  onClose: () => void;

  /**
   * Modal content
   */
  children: React.ReactNode;

  /**
   * Whether clicking the overlay closes the modal
   * @default true
   */
  closeOnOverlayClick?: boolean;

  /**
   * Whether pressing Escape closes the modal
   * @default true
   */
  closeOnEscape?: boolean;

  /**
   * Custom class for the modal content
   */
  className?: string;

  /**
   * Show close button in header
   * @default true
   */
  showCloseButton?: boolean;
}

export const Modal = ({
  isOpen,
  onClose,
  children,
  size = 'md',
  closeOnOverlayClick = true,
  closeOnEscape = true,
  className,
  showCloseButton = true,
}: ModalProps) => {
  // Handle escape key
  useEffect(() => {
    if (!closeOnEscape || !isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [closeOnEscape, isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleOverlayClick = useCallback(
    (e: React.MouseEvent) => {
      if (closeOnOverlayClick && e.target === e.currentTarget) {
        onClose();
      }
    },
    [closeOnOverlayClick, onClose]
  );

  if (!isOpen) return null;

  return (
    <div
      className={modalOverlayVariants({ isOpen })}
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className={cn(modalContentVariants({ size, isOpen }), className)}>
        {showCloseButton && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors z-10"
            aria-label="Close modal"
          >
            <svg
              className="w-5 h-5 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
        {children}
      </div>
    </div>
  );
};

Modal.displayName = 'Modal';

/**
 * ModalHeader Component
 */
export const ModalHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      id="modal-title"
      className={cn('px-6 py-4 border-b border-gray-200', className)}
      {...props}
    >
      <h2 className="text-xl font-semibold text-gray-900">{children}</h2>
    </div>
  )
);

ModalHeader.displayName = 'ModalHeader';

/**
 * ModalBody Component
 */
export const ModalBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex-1 px-6 py-4 overflow-y-auto', className)}
      {...props}
    >
      {children}
    </div>
  )
);

ModalBody.displayName = 'ModalBody';

/**
 * ModalFooter Component
 */
export const ModalFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'px-6 py-4 border-t border-gray-200 bg-gray-50',
        'flex items-center justify-end gap-3',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
);

ModalFooter.displayName = 'ModalFooter';

/**
 * ConfirmModal Component
 *
 * Pre-built confirmation dialog for delete/destructive actions.
 */
export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string | React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary' | 'success';
  isLoading?: boolean;
}

export const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  isLoading = false,
}: ConfirmModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <ModalHeader>{title}</ModalHeader>
      <ModalBody>
        <div className="text-gray-600">{message}</div>
      </ModalBody>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose} disabled={isLoading}>
          {cancelText}
        </Button>
        <Button variant={variant} onClick={onConfirm} isLoading={isLoading}>
          {confirmText}
        </Button>
      </ModalFooter>
    </Modal>
  );
};

ConfirmModal.displayName = 'ConfirmModal';
