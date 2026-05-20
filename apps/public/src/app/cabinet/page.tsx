'use client';

import { useState, useEffect, useRef, type SetStateAction } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getApiErrorMessage } from '@apartments/shared';
import { getCurrentUser, isLoggedIn, getCurrentUserFromApi, getMyBusinessApplications, payForListing } from '@/shared/libs/api';
import { useToast } from '@/shared/contexts/ToastContext';
import { Button } from '@/design-system';
import { CabinetTabs, CabinetSkeleton, CabinetTabView, ListingsTabView, ProfileTabView, BiznesTabView, CabinetTab, useListings, useTransactions, useAgentRequests } from '@/modules/cabinet';
import { PackagesAndPromotionsView, TopUpModal, usePersonalAccount, TrialStatusBanner } from '@/modules/packages';
import { useI18n } from '@/shared/contexts/I18nContext';

export default function CabinetPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const { showToast } = useToast();
  // Support ?tab=...&filter=... and ?my-listings=true&waiting-pay=true (notification link)
  const tabParam = searchParams.get('tab');
  const myListings = searchParams.get('my-listings') === 'true';
  const waitingPay = searchParams.get('waiting-pay') === 'true';
  const filterParam = searchParams.get('filter');
  const tabFromUrl: CabinetTab =
    (tabParam as CabinetTab) || (myListings || waitingPay ? 'listings' : 'cabinet');
  const filterFromUrl = filterParam || (waitingPay ? 'payment_pending' : 'all');

  const [activeTab, setActiveTab] = useState<CabinetTab>(tabFromUrl);
  const [user, setUser] = useState<any>(null);
  const [hasBusinessAccess, setHasBusinessAccess] = useState(false);
  const [businessEntity, setBusinessEntity] = useState<{ type: 'agency' | 'residential_complex' | 'individual_agent'; id: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>(filterFromUrl);
  const {
    listings,
    loading,
    filteredListings,
    stats,
    paymentPendingCount,
    loadListings,
  } = useListings(activeTab, statusFilter);
  const [transactionFilter, setTransactionFilter] = useState<'all' | 'personal_account' | 'packages_promotions'>('all');
  const {
    transactions,
    transactionsLoading,
    transactionsError,
  } = useTransactions(activeTab, transactionFilter);
  const {
    joinRequests,
    myAgency,
    loadAgentData,
    handleApproveRequest,
    handleRejectRequest,
  } = useAgentRequests({ user, showToast, loadListings });
  const { account, topUp, refresh } = usePersonalAccount();
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const currentBalance = account != null ? Number(account.balance) : 0;
  const paymentRedirectHandled = useRef(false);

  // Handle payment gateway redirect (user returns from bank payment page)
  useEffect(() => {
    const payment = searchParams.get('payment');
    if (!payment) {
      paymentRedirectHandled.current = false;
      return;
    }
    if (paymentRedirectHandled.current) return;
    paymentRedirectHandled.current = true;

    const params = new URLSearchParams(searchParams.toString());
    params.delete('payment');
    params.delete('reason');
    const cleanUrl = params.toString() ? `/cabinet?${params.toString()}` : '/cabinet';
    router.replace(cleanUrl, { scroll: false });

    if (payment === 'success') {
      showToast(t('cabinet.paymentSuccessToast'), 'success');
      void refresh();
    } else if (payment === 'error') {
      const reason = searchParams.get('reason') || t('cabinet.paymentErrorFallback');
      showToast(decodeURIComponent(reason), 'error');
    }
  }, [searchParams, t, showToast, refresh, router]);

  const handleTopUpFromPage = async (amount: number, paymentMethod: string) => {
    await topUp(amount, paymentMethod as 'bank_card' | 'terminal' | 'portmanat');
    loadListings();
  };

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login');
      return;
    }

    const currentUser = getCurrentUser();
    if (!currentUser) {
      router.push('/login');
      return;
    }

    console.log('[Cabinet] Current user from localStorage:', {
      id: currentUser.id,
      mobileNumber: currentUser.mobileNumber,
      userType: currentUser.userType,
    });

    // Refresh user data from backend to ensure userType is correct
    // This fixes the issue where localStorage has stale userType
    const refreshUserData = async () => {
      try {
        console.log('[Cabinet] Refreshing user data from backend...');
        const freshUserData = await getCurrentUserFromApi();
        if (!freshUserData?.id) {
          console.warn('[Cabinet] No valid session from API; redirecting to login');
          router.push('/login');
          return;
        }
        console.log('[Cabinet] Fresh user data from backend:', {
          id: freshUserData.id,
          mobileNumber: freshUserData.mobileNumber,
          userType: freshUserData.userType,
        });

        // Update state with fresh data
        const updatedUser = {
          ...currentUser,
          ...freshUserData,
          userType: freshUserData.userType || currentUser.userType,
        };
        setUser(updatedUser);
        
        // Packages tab: ONLY when user sent business request AND admin approved (per BUSINESS_FLOWS.md)
        // Source of truth: getMyBusinessApplications — approved application only
        try {
          const applications = await getMyBusinessApplications().catch(() => []);
          const approved = applications.find((app) => app.status === 'approved');

          if (approved?.entityId && approved?.serviceType) {
            const entityType =
              approved.serviceType === 'agency'
                ? 'agency'
                : approved.serviceType === 'residential_complex'
                  ? 'residential_complex'
                  : 'individual_agent';
            const entityId = approved.entityId; // agency/complex id or userId for individual_agent
            if (entityId) {
              setBusinessEntity({ type: entityType, id: entityId });
              setHasBusinessAccess(true);
              console.log('[Cabinet] Approved business application:', entityType, entityId);
            } else {
              setBusinessEntity(null);
              setHasBusinessAccess(false);
            }
          } else {
            setBusinessEntity(null);
            setHasBusinessAccess(false);
            console.log('[Cabinet] No approved business application');
          }
        } catch (err) {
          console.warn('[Cabinet] Error checking business applications:', err);
          setBusinessEntity(null);
          setHasBusinessAccess(false);
        }

        // Load join requests and agency info for ALL users
        // Any user can now receive agency join requests
        // They will become agents when they approve
        console.log('[Cabinet] Loading agency data for user:', freshUserData.userType);
        loadAgentData(freshUserData);

        // Auto-refresh join requests every 30 seconds for all users
        const interval = setInterval(() => {
          loadAgentData();
        }, 30000);

        return interval;
      } catch (err: any) {
        console.error('[Cabinet] Error refreshing user data:', err);
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          router.push('/login');
          return;
        }
        setUser(currentUser);
        loadListings();
      }
    };
    
    // Call refreshUserData which will update user state and load agent data if needed
    refreshUserData();
    loadListings();
  }, [router]);

  // Keep URL in sync with tab/filter so notification link opens correct tab and refresh keeps state
  useEffect(() => {
    const tab = searchParams.get('tab') as CabinetTab | null;
    const myList = searchParams.get('my-listings') === 'true';
    const waitPay = searchParams.get('waiting-pay') === 'true';
    const filter = searchParams.get('filter');
    const expectedTab: CabinetTab = tab || (myList || waitPay ? 'listings' : 'cabinet');
    const expectedFilter = filter || (waitPay ? 'payment_pending' : 'all');
    setActiveTab(expectedTab);
    setStatusFilter(expectedFilter);
  }, [searchParams]);

  // When user changes tab or filter, update URL so link is shareable and refresh keeps state
  const setActiveTabWithUrl = (value: SetStateAction<CabinetTab>) => {
    const tab = typeof value === 'function' ? value(activeTab) : value;
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tab);
    if (tab !== 'listings') params.delete('filter');
    router.replace(`/cabinet?${params.toString()}`, { scroll: false });
  };
  const setStatusFilterWithUrl = (filter: string) => {
    setStatusFilter(filter);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', 'listings');
    params.set('filter', filter);
    router.replace(`/cabinet?${params.toString()}`, { scroll: false });
  };

  if (!user) {
    return <CabinetSkeleton />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Trial Status Banner - shows at top when user is on trial */}
      <TrialStatusBanner variant="banner" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <CabinetTabs
          activeTab={activeTab}
          setActiveTab={setActiveTabWithUrl}
          isAgent={user?.userType === 'agent'}
          joinRequestsCount={joinRequests.length}
          hasBusinessEntity={!!businessEntity}
        />

        {/* Tab Content */}
        {activeTab === 'cabinet' && (
          <CabinetTabView
            stats={stats}
            userType={user?.userType}
            joinRequests={joinRequests}
            myAgency={myAgency}
            onApproveJoinRequest={handleApproveRequest}
            onRejectJoinRequest={handleRejectRequest}
            transactionsLoading={transactionsLoading}
            transactionsError={transactionsError}
            transactions={transactions}
            transactionFilter={transactionFilter}
            setTransactionFilter={setTransactionFilter}
          />
        )}

        {activeTab === 'listings' && (
          <ListingsTabView
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilterWithUrl}
            loading={loading}
            filteredListings={filteredListings}
            totalCount={(listings || []).length}
            paymentPendingCount={paymentPendingCount}
            publishedCount={stats.published}
            expiredCount={stats.expired}
            pendingCount={stats.pending}
            rejectedCount={stats.rejected}
            onPayForListing={async (listingId) => {
              try {
                await payForListing(listingId);
                showToast(t('cabinet.payListingPublishedSuccess'), 'success');
              } catch (err: any) {
                const msg = getApiErrorMessage(err, t('cabinet.payListingErrorFallback'));
                showToast(msg, 'error');
                throw err;
              }
            }}
            loadListings={loadListings}
            onGoToAddBalance={() => setShowTopUpModal(true)}
            entityType={businessEntity?.type}
            entityId={businessEntity?.id}
          />
        )}

        {activeTab === 'packages' && (
          <>
            {hasBusinessAccess && businessEntity ? (
              <PackagesAndPromotionsView
                entityType={businessEntity.type}
                entityId={businessEntity.id}
              />
            ) : (
              <div className="bg-white rounded-lg shadow-sm p-8">
                <div className="text-center">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    {t('cabinet.packagesTabUnavailableTitle')}
                  </h2>
                  <p className="text-gray-600 mb-6">
                    {t('cabinet.packagesTabUnavailableDescription')}
                  </p>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => setActiveTab('biznes')}
                  >
                    {t('cabinet.applyForBusinessCta')}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'biznes' && (
          <BiznesTabView userType={user?.userType} />
        )}

        {activeTab === 'profile' && (
          <ProfileTabView user={user} />
        )}

        {/* Top-up modal (opened from Ödəniş gözləyir tab or cabinet tab) */}
        <TopUpModal
          isOpen={showTopUpModal}
          onClose={() => setShowTopUpModal(false)}
          currentBalance={currentBalance}
          onTopUp={handleTopUpFromPage}
          onSuccess={async () => {
            await refresh();
            loadListings();
          }}
        />
      </div>
    </div>
  );
}
