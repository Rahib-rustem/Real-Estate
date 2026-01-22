'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getMyTransactions, Transaction, isLoggedIn } from '@/shared/libs/api';
import { getTransactionStatusBadgeProps } from '@/shared/utils/transactions';
import { useRouter } from 'next/navigation';

function PromotionsSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="mb-8">
          <div className="h-8 w-64 bg-gray-200 rounded animate-pulse mb-2"></div>
          <div className="h-4 w-80 bg-gray-200 rounded animate-pulse"></div>
        </div>
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm overflow-hidden p-6">
              <div className="h-5 w-48 bg-gray-200 rounded animate-pulse mb-3"></div>
              <div className="h-4 w-64 bg-gray-200 rounded animate-pulse mb-4"></div>
              <div className="h-24 bg-gray-200 rounded animate-pulse"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PromotionsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login');
      return;
    }
    loadTransactions();
  }, [router]);

  const loadTransactions = async () => {
    try {
      setIsLoading(true);
      const data = await getMyTransactions();
      setTransactions(data);
    } catch (err: any) {
      setError('Əməliyyatlar yüklənmədi');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badge = getTransactionStatusBadgeProps(status);
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${badge.color}`}>
        {badge.text}
      </span>
    );
  };

  const getPromotionTypeName = (type: string) => {
    const types: Record<string, string> = {
      HIGHLIGHT: 'Vurğulanmış',
      FEATURED: 'Seçilmiş',
      TOP_PLACEMENT: 'Ən Yuxarı',
    };
    return types[type] || type;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('az-AZ', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  if (isLoading) {
    return <PromotionsSkeleton />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Mənim Promosyonlarım</h1>
          <p className="text-gray-600">Bütün ödəniş tarixçəsi və aktiv promosyonlar</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Transactions List */}
        {transactions.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Hələ promosyon yoxdur</h3>
            <p className="text-gray-600 mb-6">Elanınızı irəli çəkərək daha çox müştəriyə çatın</p>
            <Link
              href="/dashboard"
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700"
            >
              Elanlarıma get
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {transaction.listing?.title || 'Elan silinib'}
                        </h3>
                        {getStatusBadge(transaction.status)}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>{formatDate(transaction.createdAt)}</span>
                        <span>•</span>
                        <span className="font-medium">{transaction.amount} {transaction.currency}</span>
                        <span>•</span>
                        <span>{transaction.paymentProvider}</span>
                      </div>
                    </div>
                    {transaction.listing && (
                      <Link
                        href={`/listings/${transaction.listingId}`}
                        className="ml-4 px-4 py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 text-sm font-medium"
                      >
                        Elana bax
                      </Link>
                    )}
                  </div>

                  {/* Listing Preview */}
                  {transaction.listing && (
                    <div className="flex gap-4 p-4 bg-gray-50 rounded-lg">
                      <div className="relative w-32 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-200">
                        {transaction.listing.media && transaction.listing.media.length > 0 ? (
                          <Image
                            src={transaction.listing.media[0].url}
                            alt={transaction.listing.title || 'Listing'}
                            fill
                            className="object-cover"
                            sizes="128px"
                            unoptimized
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm text-gray-600">Promosyon növü:</span>
                          <span className="text-sm font-semibold text-blue-600">
                            {getPromotionTypeName(transaction.type)}
                          </span>
                        </div>
                        <div className="text-sm text-gray-700">
                          {transaction.listing.address?.city}
                          {transaction.listing.address?.district && `, ${transaction.listing.address.district}`}
                        </div>
                        <div className="text-lg font-bold text-gray-900 mt-1">
                          {Math.round(transaction.listing.price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}₼
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Transaction Info */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Əməliyyat ID:</span>
                        <p className="font-mono text-xs text-gray-900 mt-1">{transaction.id.substring(0, 8)}...</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Ödəniş üsulu:</span>
                        <p className="font-medium text-gray-900 mt-1">{transaction.paymentProvider}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Məbləğ:</span>
                        <p className="font-medium text-gray-900 mt-1">{transaction.amount} {transaction.currency}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Tarix:</span>
                        <p className="font-medium text-gray-900 mt-1">
                          {new Date(transaction.createdAt).toLocaleDateString('az-AZ')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
