import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useRegisterMutation } from '@/api/authApi';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { isValidMobile, isValidPassword } from '@/shared/utils/validation';
import { Alert, Button, Card, Input, Skeleton } from '@/shared/components';

export function Register() {
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [registerMutation] = useRegisterMutation();

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-indigo-100 flex items-center justify-center">
        <Card className="w-full max-w-md p-6">
          <Skeleton variant="text" width="60%" height={24} className="mb-4" />
          <Skeleton variant="text" width="100%" height={16} className="mb-3" />
          <Skeleton variant="text" width="100%" height={40} className="mb-3" />
          <Skeleton variant="text" width="100%" height={40} className="mb-3" />
          <Skeleton variant="text" width="100%" height={40} className="mb-6" />
          <Skeleton variant="text" width="40%" height={36} />
        </Card>
      </div>
    );
  }

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidMobile(mobileNumber)) {
      setError(t('errors.invalidMobile'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('errors.passwordsDoNotMatch'));
      return;
    }

    if (!isValidPassword(password)) {
      setError(t('errors.passwordRequirements'));
      return;
    }

    setLoading(true);

    try {
      const response = await registerMutation({
        mobileNumber,
        password,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
      }).unwrap();

      // Auto-login after registration
      localStorage.setItem('authToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken ?? '');
      
      // Redirect to dashboard
      navigate('/', { replace: true });
    } catch (err: any) {
      const message = getApiErrorMessage(err, t('auth.registrationFailed'));
      setError(message || null);
    } finally {
      setLoading(false);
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
                d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{t('auth.createSuperAdminTitle')}</h1>
          <p className="text-gray-600 mt-2">{t('auth.createSuperAdminDescription')}</p>
        </div>

        {error && (
          <Alert variant="error" className="mb-6" title={t('auth.registrationFailed')}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleRegister}>
          <div className="mb-4">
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

          <div className="mb-4">
            <Input
              id="firstName"
              label={`${t('common.firstName')} (${t('common.optional')})`}
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder={t('common.firstNamePlaceholder')}
            />
          </div>

          <div className="mb-4">
            <Input
              id="lastName"
              label={`${t('common.lastName')} (${t('common.optional')})`}
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder={t('common.lastNamePlaceholder')}
            />
          </div>

          <div className="mb-4">
            <Input
              id="password"
              label={t('auth.password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.passwordPlaceholder')}
              required
              minLength={8}
            />
          </div>

          <div className="mb-6">
            <Input
              id="confirmPassword"
              label={t('auth.confirmPassword')}
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t('auth.confirmPasswordPlaceholder')}
              required
              minLength={8}
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            isLoading={loading}
            className="w-full mb-4"
          >
            {t('auth.createSuperAdmin')}
          </Button>

          <div className="text-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => navigate('/login')}
            >
              {t('auth.alreadyHaveAccountLogin')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
