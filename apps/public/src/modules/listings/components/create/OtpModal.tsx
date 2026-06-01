import { useState, useEffect, useRef } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import type { OwnerType, CreateListingFormData } from '../../types';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Alert,
} from '@/design-system';
import { Stack } from '@/design-system/layouts';
import { OtpInput } from './OtpInput';

interface OtpModalProps {
  isOpen: boolean;
  mobileNumber: string;
  otp: string;
  setOtp: (otp: string) => void;
  receivedOtp: string;
  error: string | null;
  loading: boolean;
  ownerType: OwnerType;
  formData: CreateListingFormData;
  onClose: () => void;
  onVerify: (e: React.FormEvent) => void;
  onResend: () => void;
  otpSentTime?: number | null;
  onErrorClear?: () => void;
}

export function OtpModal({
  isOpen,
  mobileNumber,
  otp,
  setOtp,
  receivedOtp,
  error,
  loading,
  ownerType,
  formData,
  onClose,
  onVerify,
  onResend,
  otpSentTime: propOtpSentTime,
  onErrorClear,
}: OtpModalProps) {
  const { t } = useI18n();
  const [resendCooldown, setResendCooldown] = useState(0);
  const hasAutoSubmitted = useRef(false);
  
  // Default no-op function if onErrorClear is not provided
  const handleErrorClear = onErrorClear || (() => {});

  // Initialize cooldown when OTP is sent (from prop or when received)
  useEffect(() => {
    if (propOtpSentTime) {
      const elapsed = Math.floor((Date.now() - propOtpSentTime) / 1000);
      const remaining = Math.max(0, 120 - elapsed); // 2 minutes = 120 seconds
      setResendCooldown(remaining);
    } else if (receivedOtp && !propOtpSentTime) {
      // Fallback: if no prop time but OTP received, start countdown
      setResendCooldown(120);
    }
  }, [propOtpSentTime, receivedOtp]);

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // Reset cooldown when modal closes
  useEffect(() => {
    if (!isOpen) {
      setResendCooldown(0);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate OTP is complete (6 digits)
    if (otp.length !== 6) {
      return; // Don't submit if incomplete
    }
    
    onVerify(e);
  };

  const handleResend = () => {
    if (resendCooldown > 0) return; // Prevent resend during cooldown
    
    setResendCooldown(120); // Reset to 2 minutes
    setOtp(''); // Clear current OTP
    onResend();
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isOtpComplete = otp.length === 6;
  const canResend = resendCooldown === 0;

  // Reset auto-submit flag when OTP changes or error occurs
  useEffect(() => {
    if (otp.length < 6 || error) {
      hasAutoSubmitted.current = false;
    }
  }, [otp, error]);

  // Auto-submit when OTP is complete
  useEffect(() => {
    // Don't auto-submit if modal is not open or already submitted
    if (!isOpen || hasAutoSubmitted.current) {
      return;
    }
    
    if (isOtpComplete && !loading && !error && otp.length === 6) {
      hasAutoSubmitted.current = true;
      // Small delay to ensure state is updated and user sees the completion
      const timer = setTimeout(() => {
        // Double-check conditions before submitting
        if (isOpen && otp.length === 6 && !error && !loading) {
          const fakeEvent = {
            preventDefault: () => {},
          } as React.FormEvent;
          onVerify(fakeEvent);
        } else {
          // If conditions changed, reset the flag
          hasAutoSubmitted.current = false;
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [otp, isOtpComplete, loading, error, onVerify, isOpen]);

  // Reset auto-submit flag when modal closes or opens
  useEffect(() => {
    if (!isOpen) {
      hasAutoSubmitted.current = false;
    } else if (isOpen && otp.length < 6) {
      // Reset when modal opens and OTP is incomplete
      hasAutoSubmitted.current = false;
    }
  }, [isOpen, otp]);

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      size="sm"
      className="!max-w-sm !w-[calc(100%-2rem)] sm:!w-auto"
    >
      <form onSubmit={handleSubmit} className="flex flex-col h-full">
        <ModalHeader className="pb-4">
          <div className="flex flex-col items-center text-center">
            <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mb-3">
              <svg
                className="w-6 h-6 text-primary-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900">OTP Təsdiqi</h2>
            <p className="text-sm text-gray-500 mt-1">Telefon nömrənizə göndərilən kodu daxil edin</p>
          </div>
        </ModalHeader>

        <ModalBody className="flex-1">
          <Stack gap={6}>
            {/* User Type Info */}
            {(ownerType || formData.ownerType) && (
              <Alert variant="info" className="py-3">
                <p className="text-sm text-gray-700">
                  Siz{' '}
                  <span className="font-semibold text-gray-900">
                    {ownerType === 'agent' || formData.ownerType === 'agent'
                      ? 'Vasitəçi (Agent)'
                      : 'Mülkiyyətçi (Owner)'}
                  </span>{' '}
                  olaraq giriş edəcəksiniz
                </p>
              </Alert>
            )}

            {/* Success Message */}
            <div className="bg-success-50 border border-success-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <svg
                  className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-success-900 mb-1">
                    OTP kodu göndərildi
                  </p>
                  <p className="text-sm text-success-700">
                    Kod <span className="font-semibold">{mobileNumber}</span> nömrəsinə göndərildi
                  </p>
                </div>
              </div>
              
              {/* Development OTP Code */}
              {receivedOtp && (
                <div className="mt-4 pt-4 border-t border-success-200">
                  <p className="text-xs font-medium text-success-600 mb-2 text-center">
                    Development rejimi - OTP kodu:
                  </p>
                  <div className="bg-white rounded-lg border-2 border-success-300 p-3">
                    <p className="text-2xl font-bold text-success-700 tracking-[0.3em] text-center font-mono">
                      {receivedOtp}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* OTP Input */}
            <div className="mt-2">
              <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                OTP Kodu
              </label>
              <OtpInput
                value={otp}
                onChange={(newOtp) => {
                  setOtp(newOtp);
                  // Clear error when user starts typing a new OTP
                  if (error && newOtp.length > 0) {
                    handleErrorClear();
                  }
                }}
                length={6}
                error={!!error}
                disabled={loading}
                autoFocus={true}
              />
              <p className="text-xs text-gray-500 mt-3 text-center">
                {isOtpComplete
                  ? t('auth.otpComplete')
                  : t('auth.otpProgress')
                      .replace('{{entered}}', String(otp.length))
                      .replace('{{total}}', '6')}
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <Alert variant="error" className="py-3">
                <p className="text-sm text-error-700">{error}</p>
              </Alert>
            )}
          </Stack>
        </ModalBody>

        <ModalFooter className="pt-3 border-t border-gray-200">
          <div className="flex flex-col sm:flex-row gap-2 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 !h-auto min-h-8 px-2.5 py-2 !text-xs leading-snug whitespace-normal"
              size="sm"
              leftIcon={
                <svg
                  className="w-3.5 h-3.5 shrink-0"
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
              }
            >
              Ləğv et
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleResend}
              disabled={loading || !canResend}
              size="sm"
              className="flex-1 !h-auto min-h-8 px-2.5 py-2 !text-xs leading-snug whitespace-normal"
              leftIcon={
                <svg
                  className="w-3.5 h-3.5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              }
            >
              {canResend ? (
                'Yenidən göndər'
              ) : (
                <span className="flex flex-col items-center gap-0.5 text-center">
                  <span>Yenidən göndər</span>
                  <span className="text-[0.65rem] font-medium tabular-nums text-gray-600">
                    {formatTime(resendCooldown)}
                  </span>
                </span>
              )}
            </Button>
          </div>
        </ModalFooter>
      </form>
    </Modal>
  );
}
