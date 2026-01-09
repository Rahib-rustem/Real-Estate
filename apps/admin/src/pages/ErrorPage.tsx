import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { Button, Card } from '../components';
import { RefreshIcon, HomeIcon, ArrowLeftIcon } from '../components/icons';

interface ErrorPageProps {
  error?: Error;
  resetError?: () => void;
}

export function ErrorPage({ error, resetError }: ErrorPageProps) {
  const navigate = useNavigate();
  
  // Safe translation hook - works even if I18nProvider is not available
  let t: (key: string, fallback?: string) => string;
  try {
    const i18n = useI18n();
    t = (key: string, fallback?: string) => {
      try {
        const translated = i18n.t(key);
        // If translation returns the key itself, use fallback
        return translated === key && fallback ? fallback : translated;
      } catch {
        return fallback || key;
      }
    };
  } catch (err) {
    // Fallback if I18nProvider is not available (shouldn't happen now, but safe)
    t = (key: string, fallback?: string) => fallback || key;
  }

  const handleRefresh = () => {
    if (resetError) {
      resetError();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full text-center" padding="lg">
        {/* Error Illustration */}
        <div className="mb-8">
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-gradient-to-r from-red-400 to-orange-400 rounded-full blur-3xl opacity-20 animate-pulse"></div>
            <div className="relative bg-gradient-to-br from-red-100 to-orange-100 rounded-full w-32 h-32 flex items-center justify-center mx-auto">
              <svg
                className="w-20 h-20 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl font-bold text-gray-900 mb-3">
          {t('errors.somethingWentWrong') || 'Something Went Wrong'}
        </h1>

        {/* Description */}
        <p className="text-lg text-gray-600 mb-6 max-w-md mx-auto">
          {t('errors.genericDescription') || 
            "We encountered an unexpected error. Don't worry, our team has been notified and is working on fixing it."}
        </p>

        {/* Error Details (only in development) */}
        {error && process.env.NODE_ENV === 'development' && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg text-left">
            <p className="text-sm font-semibold text-red-900 mb-2">Error Details:</p>
            <p className="text-xs text-red-700 font-mono break-all">{error.message}</p>
            {error.stack && (
              <details className="mt-2">
                <summary className="text-xs text-red-600 cursor-pointer hover:text-red-700">
                  Stack Trace
                </summary>
                <pre className="text-xs text-red-600 mt-2 overflow-auto max-h-40">
                  {error.stack}
                </pre>
              </details>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            variant="primary"
            size="lg"
            icon={<RefreshIcon className="w-5 h-5" />}
            onClick={handleRefresh}
          >
            {t('common.refresh') || 'Refresh Page'}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            icon={<ArrowLeftIcon className="w-5 h-5" />}
            onClick={() => navigate(-1)}
          >
            {t('common.goBack')}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            icon={<HomeIcon className="w-5 h-5" />}
            onClick={() => navigate('/')}
          >
            {t('common.goHome')}
          </Button>
        </div>

        {/* Support Info */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-2">
            {t('errors.needHelp') || 'Need help?'}
          </p>
          <button
            onClick={() => navigate('/support-tickets')}
            className="text-sm text-indigo-600 hover:text-indigo-700 hover:underline transition-colors font-medium"
          >
            {t('errors.contactSupport') || 'Contact Support'}
          </button>
        </div>
      </Card>
    </div>
  );
}

