'use client';

import { useState } from 'react';
import { EmailIcon } from './icons/EmailIcon';
import { subscribeNewsletter } from '@/shared/libs/api';

type NewsletterStatus = 'idle' | 'loading' | 'success' | 'error';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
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
      const message = error?.response?.data?.message || error?.message || 'Xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.';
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
        return 'Göndərilir...';
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      default:
        return 'Abunə ol';
    }
  };

  return (
    <div className="group">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300 border border-gray-700/50">
          <EmailIcon />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">Xəbərlər</p>
          <p className="text-sm text-gray-300 mb-3 leading-relaxed">
            Yeni elanlar haqqında məlumat alın
          </p>
          <form onSubmit={handleSubmit} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="E-poçt ünvanı"
                required
                disabled={status === 'loading'}
                className="flex-1 px-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm"
              />
              <button
                type="submit"
                disabled={status === 'loading' || status === 'success'}
                className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
              >
                {getButtonText()}
              </button>
            </div>
            {status === 'success' && (
              <p className="text-green-400 text-xs font-medium animate-pulse">
                Təşəkkürlər! Təsdiqləmə linki e-poçt ünvanınıza göndərildi. Zəhmət olmasa e-poçtunuzu yoxlayın.
              </p>
            )}
            {status === 'error' && (
              <p className="text-red-400 text-xs font-medium animate-pulse">
                {errorMessage || 'Xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.'}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

