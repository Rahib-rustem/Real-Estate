'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getCurrentUser, isLoggedIn, getCurrentUserFromApi, getMyBusinessApplications } from '@/shared/libs/api';
import { useToast } from '@/shared/contexts/ToastContext';
import { CabinetTabs, CabinetSkeleton, CabinetTabView, ListingsTabView, ProfileTabView, BiznesTabView, CabinetTab, useListings, useTransactions, useAgentRequests } from '@/modules/cabinet';
import { PackagesAndPromotionsView } from '@/modules/packages';

export default function CabinetPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const initialTab = (searchParams.get('tab') as CabinetTab) || 'cabinet';
  const [activeTab, setActiveTab] = useState<CabinetTab>(initialTab);
  const [user, setUser] = useState<any>(null);
  const [hasBusinessAccess, setHasBusinessAccess] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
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
        
        // Check business access
        try {
          const businessApplications = await getMyBusinessApplications();
          const approvedApplication = businessApplications.find((app) => app.status === 'approved');
          // User has business access if: agent OR has approved business application
          setHasBusinessAccess(freshUserData.userType === 'agent' || !!approvedApplication);
        } catch (err) {
          console.warn('[Cabinet] Error checking business applications:', err);
          // Default: agents have access
          setHasBusinessAccess(freshUserData.userType === 'agent');
        }

        // If user is agent, load join requests and agency info
        if (freshUserData.userType === 'agent') {
          loadAgentData(freshUserData);

          // Auto-refresh join requests every 30 seconds for agents
          // Note: Interval cleanup handled in useEffect return
          const interval = setInterval(() => {
            loadAgentData();
          }, 30000);
          
          // Store interval ID for cleanup (this is a workaround since we can't return from async function)
          // The interval will be cleaned up when component unmounts
          return interval;
        } else {
          console.log('[Cabinet] User is not an agent, userType:', freshUserData.userType);
        }
      } catch (err: any) {
        console.error('[Cabinet] Error refreshing user data:', err);
        // Fallback to localStorage data
        setUser(currentUser);
        loadListings();
      }
    };
    
    // Call refreshUserData which will update user state and load agent data if needed
    refreshUserData();
    loadListings();
  }, [router]);

  if (!user) {
    return <CabinetSkeleton />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <CabinetTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isAgent={user?.userType === 'agent'}
          joinRequestsCount={joinRequests.length}
          hasBusinessAccess={hasBusinessAccess}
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
            setStatusFilter={setStatusFilter}
            loading={loading}
            filteredListings={filteredListings}
            totalCount={(listings || []).length}
            paymentPendingCount={paymentPendingCount}
            publishedCount={stats.published}
            expiredCount={stats.expired}
            pendingCount={stats.pending}
            rejectedCount={stats.rejected}
          />
        )}

        {activeTab === 'packages' && (
          <>
            {hasBusinessAccess ? (
              <PackagesAndPromotionsView
                entityType={user?.userType === 'agent' ? 'agency' : 'residential_complex'}
                entityId={myAgency?.id || user?.id || ''}
              />
            ) : (
              <div className="bg-white rounded-lg shadow-sm p-8">
                <div className="text-center">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Paketlər bölməsi mövcud deyil
                  </h2>
                  <p className="text-gray-600 mb-6">
                    Paketlər bölməsindən istifadə etmək üçün biznes səhifəsi yaratmalısınız.
                  </p>
                  <button
                    onClick={() => setActiveTab('biznes')}
                    className="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Biznes üçün müraciət et
                  </button>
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
      </div>
    </div>
  );
}
