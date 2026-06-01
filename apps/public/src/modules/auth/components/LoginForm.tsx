'use client';

import { useState, useEffect, useRef, useCallback, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/shared/contexts/I18nContext';
import { requestOtp, verifyOtp } from '@/shared/libs/api';
import { Button, Alert, PhoneInput } from '@/design-system';
import { OtpInput } from '@/modules/listings/components/create/OtpInput';

const PhoneIcon = () => (
  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
  </svg>
);

const LockIcon = () => (
  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
  </svg>
);

const BuildingIcon = () => (
  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

export function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [receivedOtp, setReceivedOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [otpSentTime, setOtpSentTime] = useState<number | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const hasAutoSubmitted = useRef(false);

  const formattedMobile =
    mobileNumber.startsWith('+994') ? mobileNumber : `+994${mobileNumber}`;

  useEffect(() => {
    if (step !== 'otp' || !otpSentTime) return;
    const elapsed = Math.floor((Date.now() - otpSentTime) / 1000);
    const remaining = Math.max(0, 120 - elapsed);
    setResendCooldown(remaining);
  }, [step, otpSentTime]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (otp.length < 6 || error) {
      hasAutoSubmitted.current = false;
    }
  }, [otp, error]);

  const isOtpComplete = otp.length === 6;
  const canResend = resendCooldown === 0;

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMobileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await requestOtp(formattedMobile);
      if (response.otp) {
        setReceivedOtp(response.otp);
      }
      setOtp('');
      setOtpSentTime(Date.now());
      setResendCooldown(120);
      setStep('otp');
    } catch (err: unknown) {
      const anyErr = err as { response?: { data?: { messageAz?: string; message?: string } } };
      if (anyErr.response?.data?.messageAz || anyErr.response?.data?.message) {
        setError(anyErr.response.data.messageAz || anyErr.response.data.message || '');
      } else {
        setError(t('auth.otpSendError'));
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = useCallback(
    async (code: string) => {
      if (code.length !== 6) return;
      setError('');
      setLoading(true);

      try {
        await verifyOtp(formattedMobile, code);
        router.push('/');
      } catch (err: unknown) {
        const anyErr = err as {
          response?: { status?: number; data?: { messageAz?: string; message?: string } };
        };
        if (anyErr.response?.status === 401) {
          setError(t('auth.otpInvalidOrExpired'));
        } else if (anyErr.response?.data?.messageAz || anyErr.response?.data?.message) {
          setError(anyErr.response.data.messageAz || anyErr.response.data.message || '');
        } else {
          setError(t('auth.loginGenericError'));
        }
      } finally {
        setLoading(false);
      }
    },
    [formattedMobile, router, t],
  );

  const handleOtpSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    void verifyCode(otp);
  };

  useEffect(() => {
    if (step !== 'otp' || hasAutoSubmitted.current) return;
    if (!isOtpComplete || loading || error) return;

    hasAutoSubmitted.current = true;
    const timer = setTimeout(() => {
      void verifyCode(otp);
    }, 300);
    return () => clearTimeout(timer);
  }, [step, otp, isOtpComplete, loading, error, verifyCode]);

  const handleBack = () => {
    setStep('mobile');
    setOtp('');
    setReceivedOtp('');
    setOtpSentTime(null);
    setResendCooldown(0);
    setError('');
    hasAutoSubmitted.current = false;
  };

  const handleResend = async () => {
    if (!canResend || loading) return;
    setResendCooldown(120);
    setOtpSentTime(Date.now());
    setOtp('');
    setError('');
    setLoading(true);
    try {
      const response = await requestOtp(formattedMobile);
      if (response.otp) {
        setReceivedOtp(response.otp);
      } else {
        setReceivedOtp('');
      }
    } catch (err: unknown) {
      const anyErr = err as { response?: { data?: { messageAz?: string; message?: string } } };
      if (anyErr.response?.data?.messageAz || anyErr.response?.data?.message) {
        setError(anyErr.response.data.messageAz || anyErr.response.data.message || '');
      } else {
        setError(t('auth.otpSendError'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10 sm:py-14">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center justify-center gap-2 mb-5">
            <div className="w-11 h-11 bg-primary-600 rounded-xl flex items-center justify-center shadow-md shadow-primary-600/25">
              <BuildingIcon />
            </div>
            <span className="text-xl font-semibold text-gray-900">{t('common.siteName')}</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white shadow-lg overflow-hidden">
          {step === 'mobile' ? (
            <form onSubmit={handleMobileSubmit} className="flex flex-col">
              <div className="px-6 pt-6 pb-4 border-b border-gray-100">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mb-3">
                    <PhoneIcon />
                  </div>
                  <h1 className="text-xl font-semibold text-gray-900">{t('auth.login')}</h1>
                  <p className="text-sm text-gray-500 mt-1">{t('auth.loginSubtitleUser')}</p>
                </div>
              </div>
              <div className="px-6 py-6 space-y-5">
                {error && (
                  <Alert variant="error" className="py-3">
                    <p className="text-sm text-error-700">{error}</p>
                  </Alert>
                )}
                <PhoneInput
                  label={t('auth.mobileNumber')}
                  value={mobileNumber}
                  onChange={setMobileNumber}
                  placeholder="(XX) XXX-XX-XX"
                  required
                  showCountrySelector={false}
                  countryCode="+994"
                />
                <Button type="submit" variant="primary" size="lg" fullWidth isLoading={loading}>
                  {loading ? t('auth.wait') : t('auth.sendOtp')}
                </Button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleOtpSubmit(e);
              }}
              className="flex flex-col"
            >
              <div className="px-6 pt-6 pb-4 border-b border-gray-100">
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mb-3">
                    <LockIcon />
                  </div>
                  <h1 className="text-xl font-semibold text-gray-900">{t('auth.otpStep')}</h1>
                  <p className="text-sm text-gray-500 mt-1">{t('auth.enterOtp')}</p>
                </div>
              </div>
              <div className="px-6 py-6 space-y-5">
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
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-success-900 mb-1">{t('auth.otpSent')}</p>
                      <p className="text-sm text-success-700 break-words">
                        {t('auth.otpSentTo').replace('{{number}}', formattedMobile)}
                      </p>
                    </div>
                  </div>
                  {receivedOtp && process.env.NODE_ENV !== 'production' && (
                    <div className="mt-4 pt-4 border-t border-success-200">
                      <p className="text-xs font-medium text-success-600 mb-2 text-center">
                        {t('auth.devModeOtp')}
                      </p>
                      <div className="bg-white rounded-lg border-2 border-success-300 p-3">
                        <p className="text-2xl font-bold text-success-700 tracking-[0.3em] text-center font-mono">
                          {receivedOtp}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                    {t('auth.otpCode')}
                  </label>
                  <OtpInput
                    value={otp}
                    onChange={(newOtp) => {
                      setOtp(newOtp);
                      if (error && newOtp.length > 0) setError('');
                    }}
                    length={6}
                    error={!!error}
                    disabled={loading}
                    autoFocus
                  />
                  <p className="text-xs text-gray-500 mt-3 text-center">
                    {isOtpComplete
                      ? t('auth.otpComplete')
                      : t('auth.otpProgress')
                          .replace('{{entered}}', String(otp.length))
                          .replace('{{total}}', '6')}
                  </p>
                </div>

                {error && (
                  <Alert variant="error" className="py-3">
                    <p className="text-sm text-error-700">{error}</p>
                  </Alert>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleBack}
                    className="flex-1 !h-auto min-h-8 px-2.5 py-2 !text-xs leading-snug whitespace-normal text-balance"
                    leftIcon={
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    }
                  >
                    {t('auth.changeMobile')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleResend()}
                    disabled={loading || !canResend}
                    className="flex-1 !h-auto min-h-8 px-2.5 py-2 !text-xs leading-snug whitespace-normal"
                    leftIcon={
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                      t('auth.resendOtp')
                    ) : (
                      <span className="flex flex-col items-center gap-0.5 text-center">
                        <span>{t('auth.resendOtp')}</span>
                        <span className="text-[0.65rem] font-medium tabular-nums text-gray-600">
                          {formatTime(resendCooldown)}
                        </span>
                      </span>
                    )}
                  </Button>
                </div>

                <Button type="submit" variant="primary" size="lg" fullWidth isLoading={loading} className="mt-1">
                  {loading ? t('auth.wait') : t('auth.login')}
                </Button>
              </div>
            </form>
          )}
        </div>

        <p className="text-center mt-6">
          <Link href="/" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">
            {t('common.goHome')}
          </Link>
        </p>
      </div>
    </div>
  );
}
