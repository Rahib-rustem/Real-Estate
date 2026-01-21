import { useNavigate } from 'react-router-dom';
import { useI18n } from '../shared/contexts/I18nContext';
import { Button, Card } from '../shared/components';
import { HomeIcon, ArrowLeftIcon } from '../shared/components/icons';

export function NotFound() {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full text-center" padding="lg">
        {/* 404 Illustration */}
        <div className="mb-8">
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full blur-3xl opacity-20 animate-pulse"></div>
            <div className="relative bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full w-32 h-32 flex items-center justify-center mx-auto">
              <svg
                className="w-20 h-20 text-indigo-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Error Code */}
        <h1 className="text-9xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-4">
          404
        </h1>

        {/* Title */}
        <h2 className="text-3xl font-bold text-gray-900 mb-3">
          {t('errors.pageNotFound')}
        </h2>

        {/* Description */}
        <p className="text-lg text-gray-600 mb-8 max-w-md mx-auto">
          {t('errors.pageNotFoundDescription')}
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            variant="primary"
            size="lg"
            icon={<ArrowLeftIcon className="w-5 h-5" />}
            onClick={() => navigate(-1)}
          >
            {t('common.goBack')}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            icon={<HomeIcon className="w-5 h-5" />}
            onClick={() => navigate('/')}
          >
            {t('common.goHome')}
          </Button>
        </div>

        {/* Helpful Links */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <p className="text-sm text-gray-500 mb-4">
            {t('errors.helpfulLinks')}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/statistics')}
              className="text-indigo-600 hover:text-indigo-700"
            >
              {t('admin.statistics')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/listings')}
              className="text-indigo-600 hover:text-indigo-700"
            >
              {t('listings.title')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/users')}
              className="text-indigo-600 hover:text-indigo-700"
            >
              {t('admin.users')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/support-tickets')}
              className="text-indigo-600 hover:text-indigo-700"
            >
              {t('admin.supportTickets')}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
