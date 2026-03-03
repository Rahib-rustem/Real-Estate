import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useI18n } from '../shared/contexts/I18nContext';
import { getNotification } from '../lib/api';
import { PageHeader, Button, Card, Skeleton } from '../shared/components';
import type { Notification } from '../lib/api';

export function SystemErrorDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [notification, setNotification] = useState<Notification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError('Missing notification ID');
      return;
    }
    let cancelled = false;
    getNotification(id).then((data) => {
      if (cancelled) return;
      setNotification(data || null);
      setError(data ? null : 'Notification not found');
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const metadata = notification?.metadata || {};
  const detailEntries = Object.entries(metadata).filter(
    ([key]) => !['action', 'priority'].includes(key),
  );

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/system/errors')}>
          ← {t('common.back')}
        </Button>
        <PageHeader
          title={t('admin.systemErrors', { defaultValue: 'System Errors' })}
          description={notification ? notification.title : undefined}
        />
      </div>

      {loading ? (
        <Card>
          <div className="p-6">
            <Skeleton variant="text" width="100%" height={24} className="mb-4" />
            <Skeleton variant="text" width="80%" height={80} />
          </div>
        </Card>
      ) : error || !notification ? (
        <Card>
          <div className="p-8 text-center">
            <div className="text-red-500 text-4xl mb-4">⚠</div>
            <p className="text-gray-600 mb-4">
              {error === 'Notification not found'
                ? t('admin.notificationNotFound', { defaultValue: 'Notification not found' })
                : error}
            </p>
            <Button variant="secondary" onClick={() => navigate('/system/errors')}>
              {t('admin.backToSystemErrors', { defaultValue: 'Back to System Errors' })}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card>
            <div className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-2">{notification.title}</h2>
              <p className="text-gray-600 mb-4 whitespace-pre-wrap">{notification.message}</p>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span>
                  {t('common.date')}:{' '}
                  {new Date(notification.createdAt).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'medium',
                  })}
                </span>
                <span
                  className={`px-2 py-1 rounded-lg text-xs font-medium ${
                    notification.type === 'error'
                      ? 'bg-red-100 text-red-700'
                      : notification.type === 'warning'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {notification.type}
                </span>
              </div>
            </div>
          </Card>

          {detailEntries.length > 0 && (
            <Card>
              <div className="p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4">
                  {t('admin.errorDetails', { defaultValue: 'Error Details' })}
                </h3>
                <dl className="space-y-3">
                  {detailEntries.map(([key, value]) => (
                    <div key={key} className="border-b border-gray-100 pb-3 last:border-0">
                      <dt className="text-sm font-medium text-gray-500 capitalize mb-1">
                        {key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                      </dt>
                      <dd className="text-sm text-gray-900 font-mono break-all whitespace-pre-wrap">
                        {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
