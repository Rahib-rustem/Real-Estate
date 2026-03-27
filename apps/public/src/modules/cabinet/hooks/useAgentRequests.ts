'use client';

import { useState } from 'react';
import { approveJoinRequest, rejectJoinRequest, getMyJoinRequests, getMyAgency } from '@/shared/libs/api';
import type { NotificationType } from '@/shared/components/modals';
import { useI18n } from '@/shared/contexts/I18nContext';

interface UseAgentRequestsParams {
  user: any;
  showToast: (message: string, type: NotificationType, title?: string) => void;
  loadListings: () => Promise<void>;
}

export function useAgentRequests({ user, showToast, loadListings }: UseAgentRequestsParams) {
  const { t } = useI18n();
  const [joinRequests, setJoinRequests] = useState<any[]>([]);
  const [myAgency, setMyAgency] = useState<any | null>(null);

  // Load join requests for ANY user (not just agents anymore)
  const loadJoinRequests = async () => {
    if (!user) return;
    try {
      const data = await getMyJoinRequests();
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

  const loadAgentData = async (_freshUserData?: any) => {
    try {
      const data = await getMyJoinRequests();
      // Never wrap non-arrays: 4xx bodies (e.g. { message: 'Unauthorized' }) are objects and must not become fake "requests".
      setJoinRequests(Array.isArray(data) ? data : []);

      const agency = await getMyAgency();
      setMyAgency(agency && typeof agency === "object" && "id" in agency ? agency : null);
    } catch (err: any) {
      setJoinRequests([]);
      setMyAgency(null);
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    try {
      await approveJoinRequest(requestId);

      // Show success message
      showToast(t('cabinet.joinAgencySuccess'), 'success');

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
      const errorMessage = err.response?.data?.message || t('cabinet.joinRequestApproveError');
      showToast(errorMessage, 'error');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!confirm(t('cabinet.confirmRejectInvitation'))) {
      return;
    }
    try {
      await rejectJoinRequest(requestId);
      await loadJoinRequests();
      showToast(t('cabinet.joinRequestRejected'), 'success');
    } catch (err: any) {
      console.error('[useAgentRequests] Error rejecting request:', err);
      const errorMessage = err.response?.data?.message || t('cabinet.joinRequestRejectError');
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
