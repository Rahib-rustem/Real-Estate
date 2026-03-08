import React, { useId, useRef } from 'react';
import { Button } from './Button';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useModalA11y } from '@/shared/hooks/useModalA11y';

export type ModalType = 'approve' | 'delete' | 'warning' | 'info';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  type: ModalType;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  details?: React.ReactNode;
}

const modalConfig = {
  approve: {
    iconBg: 'bg-green-100',
    iconColor: 'text-green-600',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    buttonVariant: 'success' as const,
  },
  delete: {
    iconBg: 'bg-red-100',
    iconColor: 'text-red-600',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    buttonVariant: 'danger' as const,
  },
  warning: {
    iconBg: 'bg-yellow-100',
    iconColor: 'text-yellow-600',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    buttonVariant: 'danger' as const,
  },
  info: {
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-600',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    buttonVariant: 'primary' as const,
  },
};

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  type,
  title,
  message,
  confirmText,
  cancelText,
  isLoading = false,
  details,
}: ConfirmModalProps) {
  const { t } = useI18n();
  const titleId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  useModalA11y(isOpen, onClose, containerRef);
  if (!isOpen) return null;

  const config = modalConfig[type];
  const spinner = (
    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 border border-gray-200/50 animate-in zoom-in-95 duration-200"
      >
        <div className="p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className={`w-12 h-12 ${config.iconBg} rounded-full flex items-center justify-center flex-shrink-0 ${config.iconColor}`}>
              {config.icon}
            </div>
            <div className="flex-1">
              <h3 id={titleId} className="text-xl font-bold text-gray-900">{title}</h3>
              <p className="text-sm text-gray-500 mt-1">{message}</p>
            </div>
          </div>

          {details && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              {details}
            </div>
          )}

          <div className="flex gap-3">
            <Button
              onClick={onClose}
              disabled={isLoading}
              variant="secondary"
              className="flex-1"
            >
              {cancelText || t('common.cancel')}
            </Button>
            <Button
              onClick={onConfirm}
              disabled={isLoading}
              variant={config.buttonVariant}
              icon={isLoading ? spinner : undefined}
              className="flex-1"
            >
              {isLoading ? t('common.processing') : confirmText || t('common.confirm')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
