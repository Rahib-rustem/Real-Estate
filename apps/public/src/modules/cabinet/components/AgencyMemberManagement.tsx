'use client';

import { useState, useEffect } from 'react';
import { getApiErrorMessage } from '@apartments/shared';
import {
  getMyAgencyMembers,
  inviteUserToAgency,
  removeMemberFromAgency,
  getMyAgencyPendingInvites,
  cancelAgencyInvite,
  getMyAgencyJoinRequests,
  approveAgencyJoinRequest,
  rejectAgencyJoinRequest,
  type AgencyMember,
  type AgencyJoinRequest,
} from '@/shared/libs/api';
import { useToast } from '@/shared/contexts/ToastContext';
import { Button, Input } from '@/design-system';
import { OptimizedImage } from '@/shared/components/OptimizedImage';

interface AgencyMemberManagementProps {
  agencyId: string;
  agencyName: string;
}

export function AgencyMemberManagement({ agencyId, agencyName }: AgencyMemberManagementProps) {
  const { showToast } = useToast();
  const [members, setMembers] = useState<AgencyMember[]>([]);
  const [pendingInvites, setPendingInvites] = useState<AgencyJoinRequest[]>([]);
  const [joinRequests, setJoinRequests] = useState<AgencyJoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviting, setInviting] = useState(false);
  const [activeTab, setActiveTab] = useState<'members' | 'invites' | 'requests'>('members');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [membersData, invitesData, requestsData] = await Promise.all([
        getMyAgencyMembers(),
        getMyAgencyPendingInvites(),
        getMyAgencyJoinRequests(),
      ]);
      setMembers(membersData);
      setPendingInvites(invitesData);
      setJoinRequests(requestsData);
    } catch (err: any) {
      console.error('Error loading member data:', err);
      showToast(getApiErrorMessage(err, 'Məlumatları yükləmək mümkün olmadı'), 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleInvite() {
    if (!invitePhone.trim()) {
      showToast('Zəhmət olmasa telefon nömrəsi daxil edin', 'error');
      return;
    }

    try {
      setInviting(true);
      await inviteUserToAgency(invitePhone.trim(), inviteMessage.trim() || undefined);
      showToast('Dəvət göndərildi', 'success');
      setInvitePhone('');
      setInviteMessage('');
      await loadData();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Dəvət göndərmək mümkün olmadı'), 'error');
    } finally {
      setInviting(false);
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!confirm('Bu üzvü silmək istədiyinizə əminsiniz?')) return;

    try {
      await removeMemberFromAgency(memberId);
      showToast('Üzv silindi', 'success');
      await loadData();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Üzvü silmək mümkün olmadı'), 'error');
    }
  }

  async function handleCancelInvite(inviteId: string) {
    try {
      await cancelAgencyInvite(inviteId);
      showToast('Dəvət ləğv edildi', 'success');
      await loadData();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Dəvəti ləğv etmək mümkün olmadı'), 'error');
    }
  }

  async function handleApproveRequest(requestId: string) {
    try {
      await approveAgencyJoinRequest(requestId);
      showToast('Müraciət qəbul edildi', 'success');
      await loadData();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Müraciəti qəbul etmək mümkün olmadı'), 'error');
    }
  }

  async function handleRejectRequest(requestId: string) {
    try {
      await rejectAgencyJoinRequest(requestId);
      showToast('Müraciət imtina edildi', 'success');
      await loadData();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Müraciəti ləğv etmək mümkün olmadı'), 'error');
    }
  }

  function getMemberName(member: AgencyMember): string {
    const profile = member.customer?.profileData;
    if (profile?.firstName) {
      return `${profile.firstName} ${profile.lastName || ''}`.trim();
    }
    return member.customer?.mobileNumber || 'İstifadəçi';
  }

  function getRequestUserName(request: AgencyJoinRequest): string {
    const profile = request.customer?.profileData;
    if (profile?.firstName) {
      return `${profile.firstName} ${profile.lastName || ''}`.trim();
    }
    return request.customer?.mobileNumber || 'İstifadəçi';
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        Üzv İdarəetməsi
      </h3>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-4">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveTab('members')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'members'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Üzvlər ({members.length})
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveTab('invites')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'invites'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Göndərilən Dəvətlər ({pendingInvites.length})
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
            activeTab === 'requests'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Müraciətlər
          {joinRequests.length > 0 && (
            <span className="ml-1 px-2 py-0.5 text-xs bg-red-100 text-red-700 rounded-full">
              {joinRequests.length}
            </span>
          )}
        </Button>
      </div>

      {/* Members Tab */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          {/* Invite Form */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <h4 className="text-sm font-medium text-gray-700 mb-3">Yeni üzv dəvət et</h4>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="tel"
                value={invitePhone}
                onChange={(e) => setInvitePhone(e.target.value)}
                placeholder="Telefon nömrəsi (məs: 0501234567)"
                className="flex-1"
              />
              <Input
                type="text"
                value={inviteMessage}
                onChange={(e) => setInviteMessage(e.target.value)}
                placeholder="Mesaj (istəyə görə)"
                className="flex-1"
              />
              <Button
                type="button"
                variant="primary"
                onClick={handleInvite}
                disabled={inviting || !invitePhone.trim()}
                className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {inviting ? 'Göndərilir...' : 'Dəvət et'}
              </Button>
            </div>
          </div>

          {/* Members List */}
          {members.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-4">Hələ üzv yoxdur</p>
          ) : (
            <div className="space-y-2">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10 bg-gray-200 rounded-full overflow-hidden flex items-center justify-center">
                      {member.customer?.profileData?.avatarUrl ? (
                        <OptimizedImage
                          src={member.customer.profileData.avatarUrl}
                          alt=""
                          fill
                          className="rounded-full object-cover"
                        />
                      ) : (
                        <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{getMemberName(member)}</p>
                      <p className="text-sm text-gray-500">{member.customer?.mobileNumber}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => handleRemoveMember(member.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Üzvü sil"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pending Invites Tab */}
      {activeTab === 'invites' && (
        <div className="space-y-2">
          {pendingInvites.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-4">Gözləyən dəvət yoxdur</p>
          ) : (
            pendingInvites.map((invite) => (
              <div
                key={invite.id}
                className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{getRequestUserName(invite)}</p>
                    <p className="text-sm text-gray-500">{invite.customer?.mobileNumber}</p>
                    {invite.message && (
                      <p className="text-xs text-gray-400 mt-1">Mesaj: {invite.message}</p>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => handleCancelInvite(invite.id)}
                  className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  Ləğv et
                </Button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Join Requests Tab */}
      {activeTab === 'requests' && (
        <div className="space-y-2">
          {joinRequests.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-4">Gözləyən müraciət yoxdur</p>
          ) : (
            joinRequests.map((request) => (
              <div
                key={request.id}
                className="flex items-center justify-between p-3 bg-blue-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{getRequestUserName(request)}</p>
                    <p className="text-sm text-gray-500">{request.customer?.mobileNumber}</p>
                    {request.message && (
                      <p className="text-xs text-gray-400 mt-1">Mesaj: {request.message}</p>
                    )}
                    <p className="text-xs text-gray-400">
                      {new Date(request.createdAt).toLocaleDateString('az-AZ')}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="success"
                    onClick={() => handleApproveRequest(request.id)}
                    className="px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Qəbul et
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => handleRejectRequest(request.id)}
                    className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    Ləğv et
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
