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

  const loadJoinRequests = async () => {
    if (!user || user.userType !== 'agent') return;
    try {
      console.log('Loading join requests for user:', user?.id, user?.mobileNumber, user?.userType);
      const data = await getMyJoinRequests();
      console.log('Received join requests:', data);
      setJoinRequests(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Error loading join requests:', err);
      console.error('Error response:', err.response?.data);
      console.error('Error status:', err.response?.status);
      // Set empty array on error to avoid breaking the UI
      setJoinRequests([]);
    }
  };

  const loadMyAgency = async () => {
    if (!user || user.userType !== 'agent') return;
    try {
      const agency = await getMyAgency();
      setMyAgency(agency);
    } catch (err) {
      console.error('Error loading agency:', err);
    }
  };

  const loadAgentData = async (freshUserData?: any) => {
    try {
      if (freshUserData) {
        console.log('[Cabinet] Loading agent data for:', freshUserData.id, freshUserData.mobileNumber, freshUserData.userType);
        console.log('[Cabinet] Making API call to /users/me/join-requests');
      }

      const data = await getMyJoinRequests();
      console.log('[Cabinet] ✅ Join requests API response:', data);
      console.log('[Cabinet] Join requests type:', typeof data, 'isArray:', Array.isArray(data));

      const requestsArray = Array.isArray(data) ? data : (data ? [data] : []);
      console.log('[Cabinet] Setting join requests:', requestsArray.length, requestsArray);
      setJoinRequests(requestsArray);

      const agency = await getMyAgency();
      console.log('[Cabinet] My agency:', agency);
      setMyAgency(agency);
    } catch (err: any) {
      console.error('[Cabinet] ❌ Error loading agent data:', err);
      console.error('[Cabinet] Error message:', err.message);
      console.error('[Cabinet] Error response status:', err.response?.status);
      console.error('[Cabinet] Error response data:', err.response?.data);
      setJoinRequests([]);
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    try {
      await approveJoinRequest(requestId);
      // Reload all data after approval
      await Promise.all([
        loadJoinRequests(),
        loadMyAgency(),
        loadListings(), // Reload listings to show agency badge
      ]);
      // Force page refresh to update all components
      window.location.reload();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Sorğu qəbul edilərkən xəta baş verdi';
      showToast(errorMessage, 'error');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!confirm('Bu sorğunu rədd etmək istədiyinizə əminsiniz?')) {
      return;
    }
    try {
      await rejectJoinRequest(requestId);
      await loadJoinRequests();
      showToast('Sorğu rədd edildi.', 'success');
    } catch (err: any) {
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
