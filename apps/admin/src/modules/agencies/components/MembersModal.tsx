import { useState } from 'react';
import { Agency, User } from '@apartments/shared';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { Modal, Card, Input, Button, Tabs, Alert, ApproveIcon } from '../../../shared/components';

interface MembersModalProps {
  agency: Agency;
  members: any[];
  pendingRequests: any[];
  onClose: () => void;
  onSearchAgent: (mobileNumber: string) => Promise<User | null>;
  onSendJoinRequest: (customerId: string, message?: string) => Promise<void>;
  onAddMember: (agencyId: string, customerId: string) => Promise<void>;
  onRemoveMember: (agencyId: string, customerId: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function MembersModal({
  agency,
  members,
  pendingRequests,
  onClose,
  onSearchAgent,
  onSendJoinRequest,
  onAddMember,
  onRemoveMember,
  onRefresh,
}: MembersModalProps) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [searchMobile, setSearchMobile] = useState('');
  const [searchedAgent, setSearchedAgent] = useState<User | null>(null);
  const [searching, setSearching] = useState(false);
  const [showJoinRequestForm, setShowJoinRequestForm] = useState(false);
  const [joinRequestMessage, setJoinRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [activeTab, setActiveTab] = useState<'members' | 'pending'>('members');

  async function handleSearch() {
    if (!searchMobile.trim()) return;
    setSearching(true);
    try {
      const agent = await onSearchAgent(searchMobile);
      setSearchedAgent(agent);
      if (agent) {
        setShowJoinRequestForm(true);
      }
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
      setSearchedAgent(null);
    } finally {
      setSearching(false);
    }
  }

  async function handleSendJoinRequest() {
    if (!searchedAgent) return;
    setSendingRequest(true);
    try {
      await onSendJoinRequest(searchedAgent.id, joinRequestMessage || undefined);
      showToast(t('success.created'), 'success');
      setShowJoinRequestForm(false);
      setSearchedAgent(null);
      setSearchMobile('');
      setJoinRequestMessage('');
      await onRefresh();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    } finally {
      setSendingRequest(false);
    }
  }

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${agency.name} - ${t('agencies.members')}`}
      size="xl"
    >
      <div className="space-y-6">
        <p className="text-sm text-gray-600">
          {activeTab === 'members'
            ? `${members.length} ${t('agencies.members')}`
            : `${pendingRequests.length} ${t('agencies.pendingRequests')}`}
        </p>

        <Card padding="md" className="bg-gray-50 border-gray-200">
          <h3 className="font-semibold text-gray-900 mb-3">{t('agencies.searchAgent')}</h3>
          <p className="text-sm text-gray-600 mb-3">
            Search for any user by phone number. They will become an agent when they accept the invitation.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <Input
                type="text"
                value={searchMobile}
                onChange={(e) => setSearchMobile(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="+994501234567"
              />
            </div>
            <Button
              variant="secondary"
              onClick={handleSearch}
              disabled={searching || !searchMobile.trim()}
              isLoading={searching}
            >
              {t('common.search')}
            </Button>
          </div>

          {searchedAgent && showJoinRequestForm && (
            <div className="mt-4 p-4 bg-white border border-gray-200 rounded-lg">
              <div className="mb-3">
                <div className="flex items-center gap-2">
                  <div className="font-medium text-gray-900">{searchedAgent.mobileNumber}</div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    searchedAgent.userType === 'agent'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {searchedAgent.userType === 'agent' ? 'Agent' : 'Regular User'}
                  </span>
                </div>
                {searchedAgent.profileData?.firstName && (
                  <div className="text-sm text-gray-600">
                    {searchedAgent.profileData.firstName} {searchedAgent.profileData.lastName}
                  </div>
                )}
                {searchedAgent.userType !== 'agent' && (
                  <div className="text-xs text-blue-600 mt-1">
                    This user will become an agent when they accept the invitation.
                  </div>
                )}
              </div>
              <Input
                label={`${t('common.description')} (${t('common.name')})`}
                type="textarea"
                value={joinRequestMessage}
                onChange={(e) => setJoinRequestMessage(e.target.value)}
                placeholder={t('agencies.sendJoinRequest')}
                rows={2}
              />
              <div className="flex flex-col sm:flex-row gap-2 mt-3">
                <Button
                  onClick={handleSendJoinRequest}
                  disabled={sendingRequest}
                  isLoading={sendingRequest}
                  className="flex-1"
                >
                  {t('agencies.sendJoinRequest')}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowJoinRequestForm(false);
                    setSearchedAgent(null);
                  }}
                >
                  {t('common.cancel')}
                </Button>
              </div>
            </div>
          )}

          {searchedAgent === null && searchMobile && !searching && (
            <Alert variant="warning" className="mt-4">
              User not found. Make sure the mobile number is correct and the user is registered.
            </Alert>
          )}
        </Card>

        <Tabs
          tabs={[
            { id: 'members', label: t('agencies.members'), count: members.length },
            { id: 'pending', label: t('agencies.pendingRequests'), count: pendingRequests.length },
          ]}
          activeTab={activeTab}
          onChange={(tabId) => setActiveTab(tabId as typeof activeTab)}
        />

        {activeTab === 'members' && (
          <>
            {members.length === 0 ? (
              <div className="text-center py-8 text-gray-600">
                {t('common.noData')}
              </div>
            ) : (
              <div className="space-y-3">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <div className="font-medium text-gray-900">
                        {member.customer?.mobileNumber || t('common.unknown')}
                      </div>
                      {member.customer?.profileData?.firstName && (
                        <div className="text-sm text-gray-600">
                          {member.customer.profileData.firstName} {member.customer.profileData.lastName}
                        </div>
                      )}
                      {member.joinedAt && (
                        <div className="text-xs text-gray-500 mt-1">
                          Joined: {new Date(member.joinedAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveMember(agency.id, member.customerId)}
                      className="text-red-600 hover:text-red-700"
                    >
                      {t('agencies.removeMember')}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'pending' && (
          <>
            {pendingRequests.length === 0 ? (
              <div className="text-center py-8 text-gray-600">
                {t('common.noData')}
              </div>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((request) => (
                  <div
                    key={request.id}
                    className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
                  >
                    <div className="font-medium text-gray-900">
                      {request.customer?.mobileNumber || t('common.unknown')}
                    </div>
                    {request.customer?.profileData?.firstName && (
                      <div className="text-sm text-gray-600">
                        {request.customer.profileData.firstName} {request.customer.profileData.lastName}
                      </div>
                    )}
                    {request.message && (
                      <div className="text-sm text-gray-700 mt-2 italic">
                        "{request.message}"
                      </div>
                    )}
                    <div className="text-xs text-gray-500 mt-2">
                      Sent: {new Date(request.createdAt).toLocaleDateString()}
                    </div>
                    <div className="text-xs text-yellow-700 mt-1 font-medium">
                      Waiting for agent approval...
                    </div>
                    <div className="mt-3">
                      <Button
                        variant="success"
                        size="sm"
                        icon={<ApproveIcon className="w-4 h-4" />}
                        responsive
                        tooltip={t('common.accept')}
                        onClick={async () => {
                          await onAddMember(agency.id, request.customerId);
                          await onRefresh();
                        }}
                      >
                        {t('common.accept')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
