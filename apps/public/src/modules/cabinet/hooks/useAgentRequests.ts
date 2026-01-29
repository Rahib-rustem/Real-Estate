'use client';

import { useState } from 'react';
import { approveJoinRequest, rejectJoinRequest, getMyJoinRequests, getMyAgency } from '@/shared/libs/api';

interface UseAgentRequestsParams {
  user: any;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  loadListings: () => Promise<void>;
}

export function useAgentRequests({ user, showToast, loadListings }: UseAgentRequestsParams) {
  const [joinRequests, setJoinRequests] = useState<any[]>([]);
  const [myAgency, setMyAgency] = useState<any | null>(null);

  // Load join requests for ANY user (not just agents anymore)
  const loadJoinRequests = async () => {
    if (!user) return;
    try {
      console.log('[useAgentRequests] Loading join requests for user:', user?.id, user?.mobileNumber, user?.userType);
      const data = await getMyJoinRequests();
      console.log('[useAgentRequests] Received join requests:', data);
      setJoinRequests(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('[useAgentRequests] Error loading join requests:', err);
      // Set empty array on error to avoid breaking the UI
      setJoinRequests([]);
    }
  };

  // Load agency for ANY user (not just agents)
  const loadMyAgency = async () => {
    if (!user) return;
    try {
      const agency = await getMyAgency();
      setMyAgency(agency);
    } catch (err) {
      console.error('[useAgentRequests] Error loading agency:', err);
      setMyAgency(null);
    }
  };

  const loadAgentData = async (freshUserData?: any) => {
    try {
      if (freshUserData) {
        console.log('[useAgentRequests] Loading agency data for:', freshUserData.id, freshUserData.mobileNumber, freshUserData.userType);
      }

      const data = await getMyJoinRequests();
      console.log('[useAgentRequests] ✅ Join requests response:', data?.length || 0, 'requests');

      const requestsArray = Array.isArray(data) ? data : (data ? [data] : []);
      setJoinRequests(requestsArray);

      const agency = await getMyAgency();
      console.log('[useAgentRequests] My agency:', agency?.name || 'none');
      setMyAgency(agency);
    } catch (err: any) {
      console.error('[useAgentRequests] ❌ Error loading agency data:', err.message);
      setJoinRequests([]);
      setMyAgency(null);
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    try {
      console.log('[useAgentRequests] Approving join request:', requestId);
      await approveJoinRequest(requestId);

      // Show success message
      showToast('Agentliyə qoşuldunuz! Səhifə yenilənir...', 'success');

      // Reload all data after approval
      await Promise.all([
        loadJoinRequests(),
        loadMyAgency(),
        loadListings(), // Reload listings to show agency badge
      ]);

      // Force page refresh to update all components and reflect new agent status
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err: any) {
      console.error('[useAgentRequests] Error approving request:', err);
      const errorMessage = err.response?.data?.message || 'Sorğu qəbul edilərkən xəta baş verdi';
      showToast(errorMessage, 'error');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!confirm('Bu sorğunu rədd etmək istədiyinizə əminsiniz?')) {
      return;
    }
    try {
      console.log('[useAgentRequests] Rejecting join request:', requestId);
      await rejectJoinRequest(requestId);
      await loadJoinRequests();
      showToast('Sorğu rədd edildi.', 'success');
    } catch (err: any) {
      console.error('[useAgentRequests] Error rejecting request:', err);
      const errorMessage = err.response?.data?.message || 'Sorğu rədd edilərkən xəta baş verdi';
      showToast(errorMessage, 'error');
    }
  };

  return {
    joinRequests,
    myAgency,
    loadJoinRequests,
    loadAgentData,
    loadMyAgency,
    handleApproveRequest,
    handleRejectRequest,
  };
}
