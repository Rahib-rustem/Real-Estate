import type { OwnerType, CreateListingFormData } from '../../types';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Alert,
} from '@/design-system';
import { Stack } from '@/design-system/layouts';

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
}: OtpModalProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onVerify(e);
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      size="sm"
      className="!max-w-sm !w-[calc(100%-2rem)] sm:!w-auto"
    >
      <form onSubmit={handleSubmit} className="flex flex-col h-full">
        <ModalHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
              <svg
                className="w-5 h-5 text-primary-600"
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
            <div>
              <h2 className="text-xl font-semibold text-gray-900">OTP Təsdiqi</h2>
              <p className="text-sm text-gray-500 mt-0.5">Telefon nömrənizə göndərilən kodu daxil edin</p>
            </div>
          </div>
        </ModalHeader>

        <ModalBody className="flex-1">
          <Stack gap={5}>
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
              <Input
                label="OTP Kodu"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                autoFocus
                className="text-center text-2xl tracking-[0.3em] font-mono font-semibold"
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                6 rəqəmli kodu daxil edin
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
            <div className="flex gap-2 flex-1">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1 !h-8 !px-2.5 !text-xs !py-0"
                size="sm"
                leftIcon={
                  <svg
                    className="w-3.5 h-3.5"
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
                type="submit"
                variant="outline"
                isLoading={loading}
                className="flex-1 !h-8 !px-2.5 !text-xs !py-0 border-primary-600 text-primary-600 hover:bg-primary-50"
                size="sm"
                leftIcon={
                  !loading ? (
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  ) : undefined
                }
              >
                Təsdiqlə
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={onResend}
              disabled={loading}
              size="sm"
              className="w-full sm:w-auto !h-8 !px-2.5 !text-xs !py-0"
              leftIcon={
                <svg
                  className="w-3.5 h-3.5"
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
              Yenidən göndər
            </Button>
          </div>
        </ModalFooter>
      </form>
    </Modal>
  );
}
