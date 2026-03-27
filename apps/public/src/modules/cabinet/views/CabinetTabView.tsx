'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/design-system';
import type { Transaction, PersonalAccountTransaction } from '@/shared/libs/api';
import type { CabinetStats } from '../models/types';
import { TransactionsTable } from '../components/TransactionsTable';
import { ListingPaymentInfo } from '../components/ListingPaymentInfo';
import { TopUpModal, usePersonalAccount } from '@/modules/packages';
import type { TransactionFilter } from '../hooks/useTransactions';
import { useI18n } from '@/shared/contexts/I18nContext';

interface CabinetTabViewProps {
  stats: CabinetStats;
  userType?: string;
  joinRequests: any[];
  myAgency: any | null;
  onApproveJoinRequest: (requestId: string) => void;
  onRejectJoinRequest: (requestId: string) => void;
  transactionsLoading: boolean;
  transactionsError: string;
  transactions: (Transaction | PersonalAccountTransaction)[];
  transactionFilter: TransactionFilter;
  setTransactionFilter: (filter: TransactionFilter) => void;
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
  transactionFilter,
  setTransactionFilter,
}: CabinetTabViewProps) {
  const { t, language } = useI18n();
  const dateLocale = language === 'az' ? 'az-AZ' : language === 'ru' ? 'ru-RU' : 'en-GB';
  const { account, loading: accountLoading, error: balanceError, topUp, refresh } = usePersonalAccount();
  const [showTopUpModal, setShowTopUpModal] = useState(false);

  const currentBalance = account != null ? Number(account.balance) : 0;

  const handleTopUp = async (amount: number, paymentMethod: string) => {
    await topUp(amount, paymentMethod as 'bank_card' | 'terminal' | 'portmanat');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6">{t('cabinet.statsHeading')}</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 relative">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-gray-600">{t('cabinet.personalAccountCard')}</div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTopUpModal(true)}
                className="text-xs"
              >
                {t('cabinet.addFundsShort')}
              </Button>
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {accountLoading ? '...' : balanceError ? '—' : `₼${currentBalance.toFixed(2)}`}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {balanceError ? t('cabinet.balanceCouldNotLoad') : t('cabinet.personalAccountBalanceCaption')}
            </p>
            {balanceError && (
              <Button variant="ghost" size="sm" onClick={() => refresh()} className="mt-1 text-xs">
                {t('cabinet.refreshAction')}
              </Button>
            )}
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
            <div className="text-sm text-gray-600 mb-2">{t('cabinet.paidListingsBalanceCard')}</div>
            <div className="text-3xl font-bold text-gray-900">0</div>
            <p className="text-xs text-gray-500 mt-2">{t('cabinet.fromPackageBalanceCaption')}</p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6">
            <div className="text-sm text-gray-600 mb-2">{t('cabinet.listingStatsHeading')}</div>
            <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('cabinet.listingStatsHeading')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-700">{t('cabinet.publishedOnSite')}</span>
              <span className="text-2xl font-bold text-green-600">{stats.published}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-700">{t('cabinet.rejected')}</span>
              <span className="text-2xl font-bold text-red-600">{stats.rejected}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-gray-700">{t('cabinet.expired')}</span>
              <span className="text-2xl font-bold text-orange-600">{stats.expired}</span>
            </div>
          </div>
        </div>

        {/* Listing Payment Info - shows free listing status and payment requirements */}
        <div className="border-t border-gray-200 pt-6 mt-6">
          <ListingPaymentInfo onAddBalance={() => setShowTopUpModal(true)} />
        </div>

        {/* Agency Section - shown to ALL users who have requests or are members */}
        {(joinRequests.length > 0 || myAgency) && (
          <div className="border-t border-gray-200 pt-6 mt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">{t('cabinet.agencySection')}</h3>
              {joinRequests.length > 0 && (
                <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium animate-pulse">
                  {t('cabinet.newJoinRequestsBadge').replace('{{count}}', String(joinRequests.length))}
                </span>
              )}
            </div>

            {joinRequests.length > 0 && (
              <div className="mb-6 space-y-3">
                <h4 className="font-semibold text-gray-900 text-base">
                  {t('cabinet.agencyRequestsWithCount').replace('{{count}}', String(joinRequests.length))}
                </h4>
                {joinRequests.map((request) => (
                  <div key={request.id} className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-lg shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {request.agency?.logoUrl && (
                            <Image
                              src={request.agency.logoUrl}
                              alt={request.agency.name}
                              width={40}
                              height={40}
                              className="rounded-lg object-cover"
                            />
                          )}
                          <div className="font-bold text-gray-900 text-lg">{request.agency?.name}</div>
                          <span className="px-2 py-1 bg-yellow-200 text-yellow-800 rounded text-xs font-medium">
                            {t('cabinet.newRequestBadge')}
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
                          {t('cabinet.sentOnPrefix')}{' '}
                          {new Date(request.createdAt).toLocaleString(dateLocale, {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                        {/* Show info for non-agent users */}
                        {userType !== 'agent' && (
                          <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                            💡 {t('cabinet.joinAgencyHint')}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => onApproveJoinRequest(request.id)}
                          className="bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-700"
                        >
                          {userType === 'agent' ? t('cabinet.acceptRequest') : t('cabinet.acceptBecomeAgent')}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onRejectJoinRequest(request.id)}
                          className="bg-red-600 text-white hover:bg-red-700 border border-red-700"
                        >
                          {t('cabinet.rejectRequest')}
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
                    {t('cabinet.agentRoleBadge')}
                  </span>
                </div>
              </div>
            ) : joinRequests.length === 0 && userType === 'agent' && (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <p className="text-gray-600">{t('cabinet.notAgencyMemberYet')}</p>
                <p className="text-sm text-gray-500 mt-1">{t('cabinet.agencyInvitesAppearHere')}</p>
              </div>
            )}
          </div>
        )}

        <TransactionsTable
          transactions={transactions}
          loading={transactionsLoading}
          error={transactionsError}
          filter={transactionFilter}
          onFilterChange={setTransactionFilter}
        />
      </div>

      {/* Top Up Modal */}
      <TopUpModal
        isOpen={showTopUpModal}
        onClose={() => setShowTopUpModal(false)}
        currentBalance={currentBalance}
        onTopUp={handleTopUp}
        onSuccess={refresh}
      />
    </div>
  );
}
