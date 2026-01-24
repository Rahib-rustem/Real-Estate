'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Alert, Button } from '@/design-system';
import type { Transaction } from '@/shared/libs/api';
import { getTransactionStatusBadgeProps } from '@/shared/utils/transactions';
import type { CabinetStats } from '../models/types';
import { TransactionsSkeleton } from '../components/TransactionsSkeleton';
import { TopUpModal, usePersonalAccount } from '@/modules/packages';

interface CabinetTabViewProps {
  stats: CabinetStats;
  userType?: string;
  joinRequests: any[];
  myAgency: any | null;
  onApproveJoinRequest: (requestId: string) => void;
  onRejectJoinRequest: (requestId: string) => void;
  transactionsLoading: boolean;
  transactionsError: string;
  transactions: Transaction[];
}

export function CabinetTabView({
  stats,
  userType,
  joinRequests,
  myAgency,
  onApproveJoinRequest,
  onRejectJoinRequest,
  transactionsLoading,
  transactionsError,
  transactions,
}: CabinetTabViewProps) {
  const { account, loading: accountLoading, topUp, refresh } = usePersonalAccount();
  const [showTopUpModal, setShowTopUpModal] = useState(false);

  const currentBalance = account ? parseFloat(account.balance) : 0;

  const handleTopUp = async (amount: number, paymentMethod: string) => {
    await topUp(amount, paymentMethod as 'bank_card' | 'terminal' | 'portmanat');
    await refresh();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Statistika</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 relative">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-gray-600">Şəxsi hesab</div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTopUpModal(true)}
                className="text-xs"
              >
                Artır
              </Button>
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {accountLoading ? '...' : `₼${currentBalance.toFixed(2)}`}
            </div>
            <p className="text-xs text-gray-500 mt-2">Şəxsi hesab balansı</p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
            <div className="text-sm text-gray-600 mb-2">Ödənişli elan balansı</div>
            <div className="text-3xl font-bold text-gray-900">0</div>
            <p className="text-xs text-gray-500 mt-2">Paket balansından istifadə olunur</p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6">
            <div className="text-sm text-gray-600 mb-2">Elan statistikası</div>
            <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Elan statistikası</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-700">Hazırda saytda</span>
              <span className="text-2xl font-bold text-green-600">{stats.published}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-700">Qəbul olunmayan</span>
              <span className="text-2xl font-bold text-red-600">{stats.rejected}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-700">Vaxtı bitmiş</span>
              <span className="text-2xl font-bold text-orange-600">{stats.expired}</span>
            </div>
          </div>
        </div>

        {userType === 'agent' && (
          <div className="border-t border-gray-200 pt-6 mt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Agentlik</h3>
              {joinRequests.length > 0 && (
                <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                  {joinRequests.length} yeni sorğu
                </span>
              )}
            </div>

            {joinRequests.length > 0 && (
              <div className="mb-6 space-y-3">
                <h4 className="font-semibold text-gray-900 text-base">
                  Agentlik sorğuları ({joinRequests.length})
                </h4>
                {joinRequests.map((request) => (
                  <div key={request.id} className="p-4 bg-yellow-50 border-2 border-yellow-300 rounded-lg shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="font-bold text-gray-900 text-lg">{request.agency?.name}</div>
                          <span className="px-2 py-1 bg-yellow-200 text-yellow-800 rounded text-xs font-medium">
                            Yeni sorğu
                          </span>
                        </div>
                        {request.agency?.description && (
                          <div className="text-sm text-gray-700 mb-2">{request.agency.description}</div>
                        )}
                        {request.agency?.address && (
                          <div className="text-sm text-gray-600 mb-2">
                            📍 {request.agency.address}
                          </div>
                        )}
                        {request.message && (
                          <div className="text-sm text-gray-800 mt-3 p-3 bg-white rounded border-l-4 border-blue-500 italic">
                            &ldquo;{request.message}&rdquo;
                          </div>
                        )}
                        <div className="text-xs text-gray-500 mt-2">
                          Göndərilib: {new Date(request.createdAt).toLocaleString('az-AZ', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => onApproveJoinRequest(request.id)}
                          className="bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-700"
                        >
                          Qəbul et
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onRejectJoinRequest(request.id)}
                          className="bg-red-600 text-white hover:bg-red-700 border border-red-700"
                        >
                          Rədd et
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {myAgency ? (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {myAgency.logoUrl && (
                      <Image
                        src={myAgency.logoUrl}
                        alt={myAgency.name}
                        width={48}
                        height={48}
                        className="rounded-lg object-cover"
                        unoptimized
                      />
                    )}
                    <div>
                      <div className="font-semibold text-gray-900">{myAgency.name}</div>
                      {myAgency.description && (
                        <div className="text-sm text-gray-600 mt-1">{myAgency.description}</div>
                      )}
                      {myAgency.address && (
                        <div className="text-sm text-gray-600 mt-1">📍 {myAgency.address}</div>
                      )}
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                    Üzv
                  </span>
                </div>
              </div>
            ) : joinRequests.length === 0 && (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <p className="text-gray-600">Hələ heç bir agentliyə üzv deyilsiniz.</p>
                <p className="text-sm text-gray-500 mt-1">
                  Agentlik şirkətləri sizə sorğu göndərdikdə burada görünəcək.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="border-t border-gray-200 pt-6 mt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Əməliyyat tarixçəsi</h3>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Filter: All transactions
                }}
              >
                Bütün əməliyyatlar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Filter: Personal account
                }}
              >
                Şəxsi hesab
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // Filter: Packages and placements
                }}
              >
                Paketlər və yerləşdirmələr
              </Button>
            </div>
          </div>
          {transactionsLoading ? (
            <TransactionsSkeleton />
          ) : (
            <>
              {transactionsError && (
                <Alert variant="error" className="mb-4">
                  {transactionsError}
                </Alert>
              )}

              {transactions.length === 0 ? (
                <div className="p-4 bg-gray-50 rounded-lg text-sm text-gray-600">
                  Hal hazırda sizin əməliyyatınız yoxdur
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((transaction) => (
                    <div key={transaction.id} className="p-4 bg-white border border-gray-200 rounded-lg">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-gray-900">
                              {transaction.listing?.title || 'Elan silinib'}
                            </h4>
                                  {(() => {
                                    const badge = getTransactionStatusBadgeProps(transaction.status);
                                    return (
                                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${badge.color}`}>
                                        {badge.text}
                                      </span>
                                    );
                                  })()}
                          </div>
                          <div className="text-sm text-gray-600">
                            {new Date(transaction.createdAt).toLocaleDateString('az-AZ')}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-600">Məbləğ</div>
                          <div className="font-semibold text-gray-900">
                            {transaction.amount} {transaction.currency}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 text-xs text-gray-500">
                        Əməliyyat ID: {transaction.id.substring(0, 8)}...
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Top Up Modal */}
      <TopUpModal
        isOpen={showTopUpModal}
        onClose={() => setShowTopUpModal(false)}
        currentBalance={currentBalance}
        onTopUp={handleTopUp}
      />
    </div>
  );
}
