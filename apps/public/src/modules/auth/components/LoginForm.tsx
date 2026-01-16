'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { requestOtp, verifyOtp } from '@/shared/libs/api';
import {
  Button,
  Input,
  Alert,
  Card,
  CardBody,
  PhoneInput,
  Stepper,
} from '@/design-system';
import { Container, Stack } from '@/design-system/layouts';

// Icons
const PhoneIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
  </svg>
);

const LockIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
  </svg>
);

const BuildingIcon = () => (
  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

export function LoginForm() {
  const router = useRouter();
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [receivedOtp, setReceivedOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');

  const handleMobileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Format mobile number
      const formattedNumber = mobileNumber.startsWith('+994')
        ? mobileNumber
        : `+994${mobileNumber}`;

      const response = await requestOtp(formattedNumber);
      if (response.otp) {
        setReceivedOtp(response.otp);
      }
      setStep('otp');
    } catch (err: any) {
      if (err.response?.data?.messageAz || err.response?.data?.message) {
        setError(err.response.data.messageAz || err.response.data.message);
      } else {
        setError('OTP göndərilməsində xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const formattedNumber = mobileNumber.startsWith('+994')
        ? mobileNumber
        : `+994${mobileNumber}`;

      await verifyOtp(formattedNumber, otp);
      router.push('/');
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError('OTP yanlışdır və ya müddəti bitib');
      } else if (err.response?.data?.messageAz || err.response?.data?.message) {
        setError(err.response.data.messageAz || err.response.data.message);
      } else {
        setError('Giriş zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep('mobile');
    setOtp('');
    setReceivedOtp('');
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center px-4 py-12">
      <Container size="sm">
        <Stack gap={6} className="w-full max-w-md mx-auto">
          {/* Logo and Title */}
          <div className="text-center">
            <Link href="/" className="inline-flex items-center justify-center gap-2 mb-6">
              <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-600/30">
                <BuildingIcon />
              </div>
              <span className="text-2xl font-bold text-gray-900">Apartments.az</span>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">Daxil ol</h1>
            <p className="mt-2 text-gray-600">
              Hesabınıza daxil olmaq üçün məlumatlarınızı daxil edin
            </p>
          </div>

          {/* Steps Indicator */}
          <div className="px-4">
            <Stepper activeStep={step === 'mobile' ? 0 : 1}>
              <Stepper.Step label="Mobil nömrə" description="Nömrənizi daxil edin" />
              <Stepper.Step label="OTP Təsdiq" description="Kodu daxil edin" />
            </Stepper>
          </div>

          {/* Login Form Card */}
          <Card variant="elevated" className="shadow-xl">
            <CardBody className="p-8">
              {step === 'mobile' ? (
                <form onSubmit={handleMobileSubmit}>
                  <Stack gap={6}>
                    {/* Error Message */}
                    {error && (
                      <Alert variant="error" dismissible onDismiss={() => setError('')}>
                        {error}
                      </Alert>
                    )}

                    {/* Mobile Number Field */}
                    <PhoneInput
                      label="Mobil nömrə"
                      value={mobileNumber}
                      onChange={setMobileNumber}
                      placeholder="(XX) XXX-XX-XX"
                      required
                      error={error && !mobileNumber ? 'Mobil nömrə tələb olunur' : undefined}
                    />

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      isLoading={loading}
                    >
                      {loading ? 'Gözləyin...' : 'OTP göndər'}
                    </Button>
                  </Stack>
                </form>
              ) : (
                <form onSubmit={handleOtpSubmit}>
                  <Stack gap={6}>
                    {/* Error Message */}
                    {error && (
                      <Alert variant="error" dismissible onDismiss={() => setError('')}>
                        {error}
                      </Alert>
                    )}

                    {/* Success Message with OTP */}
                    <Alert variant="success">
                      <div>
                        <p className="text-sm">
                          OTP kodu <strong>+994{mobileNumber}</strong> nömrəsinə göndərildi.
                        </p>
                        {receivedOtp && (
                          <div className="mt-3 pt-3 border-t border-success-300">
                            <p className="text-xs text-success-600 mb-1">Development rejimi - OTP kodu:</p>
                            <p className="text-2xl font-bold text-success-800 tracking-widest text-center">
                              {receivedOtp}
                            </p>
                          </div>
                        )}
                      </div>
                    </Alert>

                    {/* OTP Field */}
                    <Input
                      label="OTP Kodu"
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      maxLength={6}
                      required
                      leftElement={<LockIcon />}
                      className="text-center text-2xl tracking-widest"
                    />

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      isLoading={loading}
                    >
                      {loading ? 'Gözləyin...' : 'Daxil ol'}
                    </Button>

                    {/* Back Button */}
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={handleBack}
                    >
                      ← Mobil nömrəni dəyiş
                    </Button>
                  </Stack>
                </form>
              )}
            </CardBody>
          </Card>

          {/* Back to Home */}
          <div className="text-center">
            <Link
              href="/"
              className="text-sm text-gray-600 hover:text-primary-600 transition-colors"
            >
              Ana səhifəyə qayıt
            </Link>
          </div>
        </Stack>
      </Container>
    </div>
  );
}
