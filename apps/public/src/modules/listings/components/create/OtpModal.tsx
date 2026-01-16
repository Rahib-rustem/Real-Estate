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
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <form onSubmit={handleSubmit}>
        <ModalHeader>OTP Təsdiqi</ModalHeader>

        <ModalBody>
          <Stack gap={4}>
            {/* User Type Info */}
            {(ownerType || formData.ownerType) && (
              <Alert variant="info">
                Siz{' '}
                <strong>
                  {ownerType === 'agent' || formData.ownerType === 'agent'
                    ? 'Vasitəçi (Agent)'
                    : 'Mülkiyyətçi (Owner)'}
                </strong>{' '}
                olaraq giriş edəcəksiniz
              </Alert>
            )}

            {/* Success Message with OTP */}
            <Alert variant="success">
              <div>
                <p className="text-sm mb-2">
                  OTP kodu <strong>{mobileNumber}</strong> nömrəsinə göndərildi.
                </p>
                {receivedOtp && (
                  <div className="mt-2 pt-2 border-t border-success-300">
                    <p className="text-xs text-success-600 mb-1">Development rejimi - OTP kodu:</p>
                    <p className="text-2xl font-bold text-success-800 tracking-widest text-center">
                      {receivedOtp}
                    </p>
                  </div>
                )}
              </div>
            </Alert>

            {/* OTP Input */}
            <Input
              label="OTP Kodu"
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              autoFocus
              className="text-center text-2xl tracking-widest"
            />

            {/* Error Message */}
            {error && (
              <Alert variant="error">{error}</Alert>
            )}
          </Stack>
        </ModalBody>

        <ModalFooter>
          <div className="flex gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Ləğv et
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={onResend}
              disabled={loading}
            >
              Yenidən göndər
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={loading}
              className="flex-1"
            >
              {loading ? 'Gözləyin...' : 'Təsdiqlə'}
            </Button>
          </div>
        </ModalFooter>
      </form>
    </Modal>
  );
}
