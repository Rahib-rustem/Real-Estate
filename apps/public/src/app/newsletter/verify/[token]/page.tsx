'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getApiErrorMessage } from '@apartments/shared';
import { verifyNewsletterEmail } from '@/shared/libs/api';

export default function NewsletterVerifyPage() {
  const params = useParams();
  const router = useRouter();
  const token = params?.token as string;
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Təsdiqləmə linki tapılmadı');
      return;
    }

    const verify = async () => {
      try {
        await verifyNewsletterEmail(token);
        setStatus('success');
        setMessage('E-poçt ünvanınız uğurla təsdiqləndi! Artıq xəbərlərə abunəsiniz.');
        setTimeout(() => {
          router.push('/');
        }, 3000);
      } catch (error: any) {
        setStatus('error');
        const errorMsg = getApiErrorMessage(error, 'Təsdiqləmə zamanı xəta baş verdi');
        if (errorMsg.includes('already verified')) {
          setMessage('Bu e-poçt ünvanı artıq təsdiqlənmişdir.');
        } else if (errorMsg.includes('Invalid')) {
          setMessage('Təsdiqləmə linki etibarsızdır və ya müddəti bitib. Zəhmət olmasa yeni abunə sorğusu göndərin.');
        } else {
          setMessage(errorMsg);
        }
      }
    };

    verify();
  }, [token, router]);

  return (
    <div className="min-h-screen bg-warm flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        {status === 'loading' && (
          <>
            <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse mx-auto mb-4"></div>
            <div className="h-6 w-40 bg-gray-200 rounded animate-pulse mx-auto mb-3"></div>
            <div className="h-4 w-56 bg-gray-200 rounded animate-pulse mx-auto"></div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Təsdiqləndi!</h1>
            <p className="text-gray-600 mb-4">{message}</p>
            <p className="text-sm text-gray-500">Səhifə 3 saniyə ərzində yönləndiriləcək...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Xəta</h1>
            <p className="text-gray-600 mb-4">{message}</p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Ana səhifəyə qayıt
            </button>
          </>
        )}
      </div>
    </div>
  );
}
