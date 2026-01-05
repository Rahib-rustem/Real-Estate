import type { OwnerType, CreateListingFormData } from '../../../types';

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-8">
        {/* Show selected user type info */}
        {(ownerType || formData.ownerType) && (
          <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg text-sm mb-4">
            <p>
              Siz <strong>{ownerType === 'agent' || formData.ownerType === 'agent' ? 'Vasitəçi (Agent)' : 'Mülkiyyətçi (Owner)'}</strong> olaraq giriş edəcəksiniz
            </p>
          </div>
        )}

        <form onSubmit={onVerify} className="space-y-4">
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
            <p className="text-sm mb-2">OTP kodu {mobileNumber} nömrəsinə göndərildi.</p>
            {receivedOtp && (
              <div className="mt-2 pt-2 border-t border-green-300">
                <p className="text-xs text-green-600 mb-1">Development - OTP:</p>
                <p className="text-2xl font-bold text-green-800 tracking-widest text-center">{receivedOtp}</p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              OTP Kodu
            </label>
            <input
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-center text-2xl tracking-widest"
              placeholder="000000"
              autoFocus
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Ləğv et
            </button>
            <button
              type="button"
              onClick={onResend}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Yenidən göndər
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
            >
              {loading ? 'Gözləyin...' : 'Təsdiqlə'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
