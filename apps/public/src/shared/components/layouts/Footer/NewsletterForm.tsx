'use client';

import { useState } from 'react';
import { EmailIcon } from './icons/EmailIcon';
import { getApiErrorMessage } from '@apartments/shared';
import { subscribeNewsletter } from '@/shared/libs/api';
import { Input, Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

type NewsletterStatus = 'idle' | 'loading' | 'success' | 'error';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const { t } = useI18n();
  const [status, setStatus] = useState<NewsletterStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');

    try {
      await subscribeNewsletter(email, 'footer');
      setStatus('success');
      setEmail('');
      setTimeout(() => setStatus('idle'), 3000);
    } catch (error: any) {
      setStatus('error');
      const message = getApiErrorMessage(error, t('footer.subscribeError'));
      setErrorMessage(message);
      setTimeout(() => {
        setStatus('idle');
        setErrorMessage('');
      }, 5000);
    }
  };

  const getButtonText = () => {
    switch (status) {
      case 'loading':
        return t('footer.subscribing');
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      default:
        return t('footer.subscribe');
    }
  };

  return (
    <div className="group">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300 border border-gray-700/50">
          <EmailIcon />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">{t('footer.newsletterTitle')}</p>
          <p className="text-sm text-gray-300 mb-3 leading-relaxed">
            {t('footer.newsletterDescription')}
          </p>
          <form onSubmit={handleSubmit} className="space-y-2">
            <div className="flex gap-2">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('footer.newsletterPlaceholder')}
                required
                disabled={status === 'loading'}
                className="flex-1"
                containerClassName="flex-1"
              />
              <Button
                type="submit"
                variant="success"
                disabled={status === 'loading' || status === 'success'}
                isLoading={status === 'loading'}
                className="whitespace-nowrap"
              >
                {getButtonText()}
              </Button>
            </div>
            {status === 'success' && (
              <p className="text-green-400 text-xs font-medium animate-pulse">
                {t('footer.subscribeSuccess')}
              </p>
            )}
            {status === 'error' && (
              <p className="text-red-400 text-xs font-medium animate-pulse">
                {errorMessage || t('footer.subscribeError')}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

