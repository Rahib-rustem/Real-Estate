import { useState, FormEvent, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useForgotPasswordMutation, useResetPasswordMutation } from '@/api/authApi';
import { Alert, Button, Card, Input, Skeleton } from '@/shared/components';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { isValidMobile } from '@/shared/utils/validation';

export function Login() {
  const { t } = useI18n();
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [resetCodeSent, setResetCodeSent] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);

  const { login, isAuthenticated, isLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [forgotPasswordMutation] = useForgotPasswordMutation();
  const [resetPasswordMutation] = useResetPasswordMutation();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/';

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(from || '/', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, from]);

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-indigo-100 flex items-center justify-center">
        <Card className="w-full max-w-md p-6">
          <Skeleton variant="text" width="60%" height={24} className="mb-4" />
          <Skeleton variant="text" width="100%" height={16} className="mb-3" />
          <Skeleton variant="text" width="100%" height={40} className="mb-3" />
          <Skeleton variant="text" width="100%" height={40} className="mb-6" />
          <Skeleton variant="text" width="40%" height={36} />
        </Card>
      </div>
    );
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidMobile(mobileNumber)) {
      setError(t('errors.invalidMobile'));
      return;
    }

    setLoading(true);

    try {
      await login(mobileNumber, password);
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidMobile(mobileNumber)) {
      setError(t('errors.invalidMobile'));
      return;
    }

    setForgotPasswordLoading(true);

    try {
      const response = await forgotPasswordMutation({ mobileNumber }).unwrap();
      setResetCodeSent(true);
      // Show the reset code if it's in the response (development mode)
      if (response.resetCode) {
        setResetCode(response.resetCode);
        setError(null);
      }
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmNewPassword) {
      setError(t('errors.passwordsDoNotMatch'));
      return;
    }

    if (newPassword.length < 8) {
      setError(t('errors.passwordTooShort'));
      return;
    }

    if (!resetCode) {
      setError(t('errors.required'));
      return;
    }

    setResetPasswordLoading(true);

    try {
      await resetPasswordMutation({ mobileNumber, code: resetCode, newPassword }).unwrap();
      showToast(t('auth.resetPasswordSuccess'), 'success');
      // Reset form and go back to login
      setShowForgotPassword(false);
      setResetCodeSent(false);
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setError(null);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setResetPasswordLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-indigo-100 flex items-center justify-center p-4">
      <Card padding="lg" shadow="lg" className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{t('admin.title')}</h1>
          <p className="text-gray-600 mt-2">{t('auth.loginSubtitle')}</p>
        </div>

        {error && (
          <Alert variant="error" className="mb-6" title={t('errors.generic')}>
            {error}
          </Alert>
        )}

        {showForgotPassword ? (
          !resetCodeSent ? (
            <form onSubmit={handleForgotPassword}>
              <div className="mb-6">
                <Input
                  id="forgot-mobile"
                  label={t('common.phone')}
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder={t('auth.mobileNumberPlaceholder')}
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={forgotPasswordLoading}
                isLoading={forgotPasswordLoading}
                className="w-full mb-3"
              >
                {t('auth.sendResetCode')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowForgotPassword(false);
                  setError(null);
                }}
                className="w-full"
              >
                {t('auth.backToLogin')}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword}>
              <div className="mb-4">
                <Input
                  label={t('common.phone')}
                  type="tel"
                  value={mobileNumber}
                  disabled
                  className="bg-gray-50 text-gray-600"
                />
              </div>
              
              {resetCode && (
                <Alert
                  variant="info"
                  className="mb-4"
                  title={t('auth.resetCodeDevTitle')}
                >
                  <span className="text-lg text-blue-900 font-mono font-bold">{resetCode}</span>
                </Alert>
              )}

              <div className="mb-4">
                <Input
                  id="reset-code"
                  label={t('auth.resetCode')}
                  type="text"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder={t('auth.resetCodePlaceholder')}
                  required
                  maxLength={6}
                  className="font-mono text-center text-lg tracking-widest"
                />
              </div>

              <div className="mb-4">
                <Input
                  id="new-password"
                  label={t('profile.newPassword')}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('auth.newPasswordPlaceholder')}
                  required
                  minLength={8}
                />
              </div>

              <div className="mb-6">
                <Input
                  id="confirm-new-password"
                  label={t('profile.confirmNewPassword')}
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder={t('auth.confirmNewPasswordPlaceholder')}
                  required
                  minLength={8}
                />
              </div>

              <Button
                type="submit"
                disabled={resetPasswordLoading}
                isLoading={resetPasswordLoading}
                className="w-full mb-3"
              >
                {t('auth.resetPassword')}
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setResetCodeSent(false);
                  setResetCode('');
                  setNewPassword('');
                  setConfirmNewPassword('');
                  setError(null);
                }}
                className="w-full mb-2"
              >
                {t('auth.requestNewCode')}
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowForgotPassword(false);
                  setResetCodeSent(false);
                  setResetCode('');
                  setNewPassword('');
                  setConfirmNewPassword('');
                  setError(null);
                }}
                className="w-full"
              >
                {t('auth.backToLogin')}
              </Button>
            </form>
          )
        ) : (
          <form onSubmit={handleLogin}>
            <div className="mb-6">
              <Input
                id="mobile"
                label={t('auth.usernameMobileLabel')}
                type="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder={t('auth.mobileNumberPlaceholder')}
                required
              />
            </div>
            <div className="mb-6">
              <Input
                id="password"
                label={t('auth.password')}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.enterPasswordPlaceholder')}
                required
              />
            </div>
            <Button
              type="submit"
              disabled={loading}
              isLoading={loading}
              className="w-full mb-3"
            >
              {t('auth.login')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowForgotPassword(true)}
              className="w-full"
            >
              {t('auth.forgotPassword')}?
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
