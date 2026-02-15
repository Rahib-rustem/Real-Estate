import { useState, useEffect } from 'react';
import {
  getAllTickets,
  assignTicket,
  updateTicketStatus,
  addTicketMessage,
  getTicketMessages,
  getAllTicketCategories,
  getTicketStatistics,
  SupportTicket,
  TicketMessage,
  TicketCategory,
  TicketStatistics,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { PageHeader, Button, Badge, Card, CardHeader, CardTitle, CardContent, Select, EmptyState, Skeleton, SkeletonCard, Input, Tabs, CheckIcon } from '../../../shared/components';

export function SupportTicketsView() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'tickets' | 'statistics'>('tickets');
  const { showToast } = useToast();

  // Tickets
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  // Categories & Stats
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [statistics, setStatistics] = useState<TicketStatistics | null>(null);

  // Message input
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  useEffect(() => {
    loadCategories();
    loadStatistics();
    loadTickets();
  }, [statusFilter, priorityFilter, categoryFilter]);

  const loadCategories = async () => {
    try {
      const data = await getAllTicketCategories();
      setCategories(data);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('errors.generic'));
      if (message) {
        showToast(message, 'error');
      }
    }
  };

  const loadStatistics = async () => {
    try {
      const data = await getTicketStatistics();
      setStatistics(data);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('errors.generic'));
      if (message) {
        showToast(message, 'error');
      }
    }
  };

  const loadTickets = async () => {
    setLoadingTickets(true);
    try {
      const filters: any = { page: 1, limit: 50 };
      if (statusFilter) filters.status = statusFilter;
      if (priorityFilter) filters.priority = priorityFilter;
      if (categoryFilter) filters.categoryId = categoryFilter;

      const result = await getAllTickets(filters);
      setTickets(result.data || []);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadTickets'));
      if (message) {
        showToast(message, 'error');
      }
    } finally {
      setLoadingTickets(false);
    }
  };

  const loadTicketMessages = async (ticketId: string) => {
    setLoadingMessages(true);
    try {
      const data = await getTicketMessages(ticketId, true);
      setMessages(data);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadMessages'));
      if (message) {
        showToast(message, 'error');
      }
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSelectTicket = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    await loadTicketMessages(ticket.id);
  };

  const handleAssignToMe = async () => {
    if (!selectedTicket) return;

    try {
      const updated = await assignTicket(selectedTicket.id);
      setSelectedTicket(updated);
      showToast('Ticket assigned to you', 'success');
      loadTickets();
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToAssignTicket'));
      if (message) {
        showToast(message, 'error');
      }
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedTicket) return;

    try {
      const updated = await updateTicketStatus(selectedTicket.id, status);
      setSelectedTicket(updated);
      showToast('Ticket status updated', 'success');
      loadTickets();
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToUpdateStatus'));
      if (message) {
        showToast(message, 'error');
      }
    }
  };

  const handleSendMessage = async () => {
    if (!selectedTicket || !messageText.trim()) return;

    setSendingMessage(true);
    try {
      await addTicketMessage(selectedTicket.id, {
        message: messageText,
        isInternal: false,
      });
      setMessageText('');
      showToast('Message sent', 'success');
      await loadTicketMessages(selectedTicket.id);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('admin.failedToSendMessage'));
      if (message) {
        showToast(message, 'error');
      }
    } finally {
      setSendingMessage(false);
    }
  };

  const getStatusBadgeVariant = (status: string): 'primary' | 'success' | 'error' | 'warning' | 'info' | 'gray' => {
    const variants: Record<string, 'primary' | 'success' | 'error' | 'warning' | 'info' | 'gray'> = {
      OPEN: 'primary',
      IN_PROGRESS: 'warning',
      WAITING_CUSTOMER: 'info',
      RESOLVED: 'success',
      CLOSED: 'gray',
    };
    return variants[status] || 'gray';
  };

  const getPriorityBadgeVariant = (priority: string): 'primary' | 'success' | 'error' | 'warning' | 'info' | 'gray' => {
    const variants: Record<string, 'primary' | 'success' | 'error' | 'warning' | 'info' | 'gray'> = {
      LOW: 'gray',
      MEDIUM: 'primary',
      HIGH: 'warning',
      URGENT: 'error',
    };
    return variants[priority] || 'gray';
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('az-AZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.supportTicketsTitle')}
        description={t('admin.supportTicketsDescription')}
      />

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'tickets', label: t('admin.tickets') },
          { id: 'statistics', label: t('admin.statisticsTab') },
        ]}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as 'tickets' | 'statistics')}
      />

      {activeTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tickets List */}
          <Card className="lg:col-span-1 flex flex-col overflow-hidden">
            <CardHeader className="flex-shrink-0">
              <CardTitle>{t('admin.filters')}</CardTitle>
            </CardHeader>
            <CardContent className="flex-shrink-0 relative z-10">
              <div className="space-y-3">
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  options={[
                    { value: '', label: t('admin.allStatus') },
                    { value: 'OPEN', label: t('admin.open') },
                    { value: 'IN_PROGRESS', label: t('admin.inProgress') },
                    { value: 'WAITING_CUSTOMER', label: t('admin.waitingCustomer') },
                    { value: 'RESOLVED', label: t('admin.resolved') },
                    { value: 'CLOSED', label: t('admin.closed') },
                  ]}
                />
                <Select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  options={[
                    { value: '', label: t('admin.allPriority') },
                    { value: 'LOW', label: t('admin.low') },
                    { value: 'MEDIUM', label: t('admin.medium') },
                    { value: 'HIGH', label: t('admin.high') },
                    { value: 'URGENT', label: t('admin.urgent') },
                  ]}
                />
                <Select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  options={[
                    { value: '', label: t('admin.allCategories') },
                    ...categories.map((cat) => ({
                      value: cat.id,
                      label: cat.name,
                    })),
                  ]}
                />
              </div>
            </CardContent>
            <div className="overflow-y-auto max-h-[600px] border-t border-gray-200 flex-1 relative z-0">

              {loadingTickets ? (
                <div className="p-8">
                  <Skeleton variant="text" width="100%" height={16} className="mb-2" />
                  <Skeleton variant="text" width="100%" height={16} className="mb-2" />
                  <Skeleton variant="text" width="100%" height={16} />
                </div>
              ) : tickets.length > 0 ? (
                <div className="space-y-2 p-2">
                  {tickets.map((ticket) => (
                    <Button
                      key={ticket.id}
                      onClick={() => handleSelectTicket(ticket)}
                      noDefaultSize
                      noDefaultVariant
                      className="w-full text-left p-0 h-auto relative z-0"
                    >
                      <Card
                        padding="md"
                        className={`transition-all border relative z-0 ${
                          selectedTicket?.id === ticket.id ? 'border-indigo-200 bg-indigo-50' : 'border-gray-100'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span className="text-sm font-medium text-gray-900">#{ticket.ticketNumber}</span>
                          <Badge variant={getPriorityBadgeVariant(ticket.priority)} size="sm">
                            {ticket.priority}
                          </Badge>
                        </div>
                        <h4 className="font-medium text-gray-900 mb-1 line-clamp-1">{ticket.subject}</h4>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant={getStatusBadgeVariant(ticket.status)} size="sm">
                            {ticket.status.replace('_', ' ')}
                          </Badge>
                          {ticket.isSlaBreached && (
                            <Badge variant="error" size="sm">
                              {t('admin.slaBreached')}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">{formatDate(ticket.createdAt)}</p>
                      </Card>
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="p-8">
                  <EmptyState
                    title={t('admin.noTicketsFound')}
                    description={
                      statistics && statistics.total > 0
                        ? `${t('admin.totalTicketsInSystem')}: ${statistics.total} (${t('admin.mayBeFiltered')})`
                        : t('admin.submitContactForm')
                    }
                  />
                </div>
              )}
            </div>
          </Card>

          {/* Ticket Detail */}
          <Card className="lg:col-span-2">
            {selectedTicket ? (
              <div className="flex flex-col h-[700px]">
                {/* Header */}
                <CardHeader className="border-b border-gray-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <CardTitle className="mb-2">{selectedTicket.subject}</CardTitle>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">#{selectedTicket.ticketNumber}</span>
                        <span className="text-gray-300">•</span>
                        <Badge variant={getStatusBadgeVariant(selectedTicket.status)} size="sm">
                          {selectedTicket.status.replace('_', ' ')}
                        </Badge>
                        <Badge variant={getPriorityBadgeVariant(selectedTicket.priority)} size="sm">
                          {selectedTicket.priority}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {!selectedTicket.assignedToId && (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={<CheckIcon className="w-4 h-4" />}
                          onClick={handleAssignToMe}
                        >
                          {t('admin.assignToMe')}
                        </Button>
                      )}
                      <Select
                        value={selectedTicket.status}
                        onChange={(e) => handleUpdateStatus(e.target.value)}
                        options={[
                          { value: 'OPEN', label: t('admin.open') },
                          { value: 'IN_PROGRESS', label: t('admin.inProgress') },
                          { value: 'WAITING_CUSTOMER', label: t('admin.waitingCustomer') },
                          { value: 'RESOLVED', label: t('admin.resolved') },
                          { value: 'CLOSED', label: t('admin.closed') },
                        ]}
                        className="w-40"
                      />
                    </div>
                  </div>
                  <div className="text-sm text-gray-600">
                    <p>{t('admin.created')}: {formatDate(selectedTicket.createdAt)}</p>
                    {selectedTicket.assignedTo && (
                      <p>
                        {t('admin.assignedToLower')}:{' '}
                        {selectedTicket.assignedTo.profileData?.firstName || selectedTicket.assignedTo.mobileNumber}
                      </p>
                    )}
                  </div>
                </CardHeader>

                {/* Messages */}
                <CardContent className="flex-1 overflow-y-auto">
                  {loadingMessages ? (
                    <div className="flex justify-center py-8">
                      <Skeleton variant="text" width="100%" height={20} className="mb-2" />
                      <Skeleton variant="text" width="100%" height={16} />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((msg) => (
                        <Card
                          key={msg.id}
                          className={`${
                            msg.senderType === 'ADMIN'
                              ? 'bg-indigo-50 ml-8'
                              : msg.senderType === 'CUSTOMER'
                              ? 'bg-gray-50 mr-8'
                              : 'bg-yellow-50'
                          }`}
                          padding="md"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-sm">
                              {msg.senderType === 'ADMIN'
                                ? msg.adminSender?.profileData?.firstName || t('admin.admin')
                                : msg.senderType === 'CUSTOMER'
                                ? msg.customerSender?.profileData?.firstName || t('admin.customer')
                                : t('admin.system')}
                            </span>
                            <span className="text-xs text-gray-500">{formatDate(msg.createdAt)}</span>
                          </div>
                          <p className="text-gray-700 text-sm whitespace-pre-wrap">{msg.message}</p>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>

                {/* Reply Input */}
                <div className="p-4 border-t border-gray-200">
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        type="textarea"
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        placeholder={t('admin.typeYourReply')}
                        rows={3}
                      />
                    </div>
                    <Button
                      variant="primary"
                      icon={<CheckIcon className="w-4 h-4" />}
                      onClick={handleSendMessage}
                      disabled={!messageText.trim() || sendingMessage}
                      isLoading={sendingMessage}
                      className="self-end"
                    >
                      {t('admin.send')}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-[700px]">
                <EmptyState
                  title={t('admin.selectTicketToView')}
                  description={t('admin.selectTicketToViewDescription')}
                />
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'statistics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statistics ? (
            <>
              <Card padding="md">
                <div className="text-sm text-gray-600 mb-1">{t('admin.totalTickets')}</div>
                <div className="text-3xl font-bold text-gray-900">{statistics.total}</div>
              </Card>
              <Card padding="md">
                <div className="text-sm text-gray-600 mb-1">{t('admin.open')}</div>
                <div className="text-3xl font-bold text-indigo-600">{statistics.open}</div>
              </Card>
              <Card padding="md">
                <div className="text-sm text-gray-600 mb-1">{t('admin.inProgress')}</div>
                <div className="text-3xl font-bold text-yellow-600">{statistics.inProgress}</div>
              </Card>
              <Card padding="md">
                <div className="text-sm text-gray-600 mb-1">{t('admin.resolved')}</div>
                <div className="text-3xl font-bold text-green-600">{statistics.resolved}</div>
              </Card>
              <Card padding="md">
                <div className="text-sm text-gray-600 mb-1">{t('admin.slaBreached')}</div>
                <div className="text-3xl font-bold text-red-600">{statistics.slaBreached}</div>
              </Card>
              <Card padding="md">
                <div className="text-sm text-gray-600 mb-1">{t('admin.unassigned')}</div>
                <div className="text-3xl font-bold text-purple-600">{statistics.unassigned}</div>
              </Card>
              <Card padding="md" className="md:col-span-2">
                <div className="text-sm text-gray-600 mb-1">{t('admin.avgResponseTimeHours')}</div>
                <div className="text-3xl font-bold text-gray-900">
                  {statistics.avgResponseTimeHours.toFixed(1)} {t('admin.hours')}
                </div>
              </Card>
            </>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 7 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
