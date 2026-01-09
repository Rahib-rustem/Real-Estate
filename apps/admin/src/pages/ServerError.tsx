import { useNavigate } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { Button, Card } from '../components';
import { RefreshIcon, HomeIcon, ArrowLeftIcon } from '../components/icons';

export function ServerError() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full text-center" padding="lg">
        {/* 500 Illustration */}
        <div className="mb-8">
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-red-400 rounded-full blur-3xl opacity-20 animate-pulse"></div>
            <div className="relative bg-gradient-to-br from-orange-100 to-red-100 rounded-full w-32 h-32 flex items-center justify-center mx-auto">
              <svg
                className="w-20 h-20 text-orange-600"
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

        {/* Error Code */}
        <h1 className="text-9xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent mb-4">
          500
        </h1>

        {/* Title */}
        <h2 className="text-3xl font-bold text-gray-900 mb-3">
          {t('errors.serverError') || 'Internal Server Error'}
        </h2>

        {/* Description */}
        <p className="text-lg text-gray-600 mb-8 max-w-md mx-auto">
          {t('errors.serverErrorDescription') || 
            "We're experiencing some technical difficulties on our end. Our team has been automatically notified and is working to resolve the issue. Please try again in a few moments."}
        </p>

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

        {/* Status Info */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
            <p className="text-sm text-orange-700">
              {t('errors.serverMaintenance') || 'Server maintenance in progress'}
            </p>
          </div>
        </div>

        {/* Support Info */}
        <div className="mt-8">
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

