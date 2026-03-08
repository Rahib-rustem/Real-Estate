import { useState, useEffect, useRef, useCallback } from 'react';
import {
  useLazyGetAllTicketsQuery,
  useAssignTicketMutation,
  useUpdateTicketStatusMutation,
  useUpdateTicketPriorityMutation,
  useAddTicketMessageMutation,
  useLazyGetTicketMessagesQuery,
  useGetAllTicketCategoriesQuery,
  useGetSupportTicketsStatisticsQuery,
  useGetAllResponseTemplatesQuery,
  useUseResponseTemplateMutation,
  useMarkTicketMessagesAsReadMutation,
  type SupportTicket,
  type TicketMessage,
} from '@/api/supportApi';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatDate, formatDateOnly } from '@/shared/utils/date';
import { PageHeader, Button, Badge, Card, CardHeader, CardTitle, CardContent, Select, EmptyState, Skeleton, SkeletonCard, Input, Tabs, CheckIcon } from '@/shared/components';
import { StatCard } from '@/modules/promotions/components/StatCard';
import { CategoriesTab } from '@/modules/support/components/CategoriesTab';
import { TemplatesTab } from '@/modules/support/components/TemplatesTab';

const TICKETS_PER_PAGE = 20;
const AUTO_REFRESH_INTERVAL = 30000; // 30 seconds

export function SupportTicketsView() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'tickets' | 'categories' | 'templates' | 'statistics'>('tickets');
  const { showToast } = useToast();

  const [getAllTickets, { isLoading: loadingTickets }] = useLazyGetAllTicketsQuery();
  const [getTicketMessages, { isLoading: loadingMessages }] = useLazyGetTicketMessagesQuery();
  const [assignTicket] = useAssignTicketMutation();
  const [updateTicketStatus] = useUpdateTicketStatusMutation();
  const [updateTicketPriority] = useUpdateTicketPriorityMutation();
  const [addTicketMessage] = useAddTicketMessageMutation();
  const [markTicketMessagesAsRead] = useMarkTicketMessagesAsReadMutation();
  const [useResponseTemplate] = useUseResponseTemplateMutation();

  const { data: categories = [] } = useGetAllTicketCategoriesQuery();
  const { data: statistics } = useGetSupportTicketsStatisticsQuery();
  const { data: responseTemplates = [] } = useGetAllResponseTemplatesQuery();

  // Tickets
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalTickets, setTotalTickets] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');

  // Message input
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [isInternalNote, setIsInternalNote] = useState(false);

  // Response templates for quick-insert
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  // Auto-refresh
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const selectedTicketRef = useRef<SupportTicket | null>(null);
  selectedTicketRef.current = selectedTicket;

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const buildFilters = useCallback((page: number) => {
    const filters: any = { page, limit: TICKETS_PER_PAGE };
    if (statusFilter) filters.status = statusFilter;
    if (priorityFilter) filters.priority = priorityFilter;
    if (categoryFilter) filters.categoryId = categoryFilter;
    if (debouncedSearch.trim()) filters.search = debouncedSearch.trim();
    return filters;
  }, [statusFilter, priorityFilter, categoryFilter, debouncedSearch]);

  const loadTickets = useCallback(
    async (page: number = 1) => {
      try {
        const result = await getAllTickets(buildFilters(page));
        if (result.data) {
          setTickets(result.data.data || []);
          setTotalTickets(result.data.total || 0);
          setTotalPages(result.data.totalPages || 1);
          setCurrentPage(page);
        } else if (result.error) {
          throw result.error;
        }
      } catch (error: unknown) {
        const message = getApiErrorMessage(error, t('admin.failedToLoadTickets'));
        if (message) showToast(message, 'error');
      }
    },
    [getAllTickets, buildFilters, t, showToast]
  );

  const loadTicketsSilent = useCallback(async () => {
    try {
      const result = await getAllTickets(buildFilters(currentPage));
      if (result.data) {
        setTickets(result.data.data || []);
        setTotalTickets(result.data.total || 0);
        setTotalPages(result.data.totalPages || 1);
      }
    } catch {
      // Silent — don't interrupt user with auto-refresh errors
    }
  }, [getAllTickets, buildFilters, currentPage]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
    loadTickets(1);
  }, [loadTickets]);

  const loadTicketMessages = useCallback(
    async (ticketId: string) => {
      try {
        const result = await getTicketMessages({ ticketId, includeInternal: true });
        if (result.data) {
          setMessages(result.data);
        } else if (result.error) {
          throw result.error;
        }
      } catch (error: unknown) {
        const message = getApiErrorMessage(error, t('admin.failedToLoadMessages'));
        if (message) showToast(message, 'error');
      }
    },
    [getTicketMessages, t, showToast]
  );

  const loadTicketMessagesSilent = useCallback(
    async (ticketId: string) => {
      try {
        const result = await getTicketMessages({ ticketId, includeInternal: true });
        if (result.data) setMessages(result.data);
      } catch {
        // Silent
      }
    },
    [getTicketMessages]
  );

  // Auto-refresh tickets & messages
  useEffect(() => {
    if (activeTab !== 'tickets') return;
    refreshIntervalRef.current = setInterval(() => {
      loadTicketsSilent();
      if (selectedTicketRef.current) {
        loadTicketMessagesSilent(selectedTicketRef.current.id);
      }
    }, AUTO_REFRESH_INTERVAL);
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
  }, [activeTab, loadTicketsSilent, loadTicketMessagesSilent]);

  const handleLoadMore = async () => {
    if (currentPage >= totalPages) return;
    setLoadingMore(true);
    try {
      const nextPage = currentPage + 1;
      const result = await getAllTickets(buildFilters(nextPage));
      if (result.data) {
        setTickets((prev) => [...prev, ...(result.data?.data || [])]);
        setCurrentPage(nextPage);
        setTotalTickets(result.data.total || 0);
        setTotalPages(result.data.totalPages || 1);
      }
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, t('admin.failedToLoadTickets'));
      if (message) showToast(message, 'error');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSelectTicket = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    await loadTicketMessages(ticket.id);
    try {
      await markTicketMessagesAsRead(ticket.id).unwrap();
    } catch {
      // Non-critical
    }
  };

  const handleAssignToMe = async () => {
    if (!selectedTicket) return;
    try {
      const updated = await assignTicket(selectedTicket.id).unwrap();
      setSelectedTicket(updated);
      showToast(t('admin.ticketAssigned'), 'success');
      loadTickets(currentPage);
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, t('admin.failedToAssignTicket'));
      if (message) showToast(message, 'error');
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedTicket) return;
    try {
      const updated = await updateTicketStatus({
        ticketId: selectedTicket.id,
        status,
      }).unwrap();
      setSelectedTicket(updated);
      showToast(t('admin.ticketStatusUpdated'), 'success');
      loadTickets(currentPage);
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, t('admin.failedToUpdateStatus'));
      if (message) showToast(message, 'error');
    }
  };

  const handleUpdatePriority = async (priority: string) => {
    if (!selectedTicket) return;
    try {
      const updated = await updateTicketPriority({
        ticketId: selectedTicket.id,
        priority,
      }).unwrap();
      setSelectedTicket(updated);
      showToast(t('admin.priorityUpdated'), 'success');
      loadTickets(currentPage);
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, t('errors.generic'));
      if (message) showToast(message, 'error');
    }
  };

  const handleSendMessage = async () => {
    if (!selectedTicket || !messageText.trim()) return;
    setSendingMessage(true);
    try {
      await addTicketMessage({
        ticketId: selectedTicket.id,
        messageData: { message: messageText, isInternal: isInternalNote },
      }).unwrap();
      setMessageText('');
      setIsInternalNote(false);
      showToast(t('admin.messageSent'), 'success');
      await loadTicketMessages(selectedTicket.id);
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, t('admin.failedToSendMessage'));
      if (message) showToast(message, 'error');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleTemplateInsert = async (templateId: string) => {
    if (!templateId) return;
    const template = responseTemplates.find((tmpl) => tmpl.id === templateId);
    if (template) {
      setMessageText((prev) => (prev ? prev + '\n' + template.content : template.content));
      setSelectedTemplateId('');
      try {
        await useResponseTemplate(templateId).unwrap();
      } catch {
        // Non-critical
      }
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


  const hasUnreadMessages = (ticket: SupportTicket): boolean => {
    return !!(ticket as any).unreadCount && (ticket as any).unreadCount > 0;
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
          { id: 'categories', label: t('admin.categoriesTab') },
          { id: 'templates', label: t('admin.templatesTab') },
          { id: 'statistics', label: t('admin.statistics') },
        ]}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as 'tickets' | 'categories' | 'templates' | 'statistics')}
      />

      {activeTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tickets List */}
          <Card className="lg:col-span-1 flex flex-col overflow-hidden">
            <CardHeader className="flex-shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle>{t('admin.filters')}</CardTitle>
                {totalTickets > 0 && (
                  <span className="text-sm text-gray-500">
                    {tickets.length} / {totalTickets}
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-shrink-0 relative z-10">
              <div className="space-y-3">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('admin.searchTickets')}
                />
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
            <div className="overflow-y-auto flex-1 border-t border-gray-200 relative z-0" style={{ maxHeight: 'calc(100vh - 420px)' }}>
              {loadingTickets ? (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} variant="text" width="100%" height={80} />
                  ))}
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
                          selectedTicket?.id === ticket.id
                            ? 'border-indigo-200 bg-indigo-50'
                            : hasUnreadMessages(ticket)
                            ? 'border-blue-200 bg-blue-50/30'
                            : 'border-gray-100'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900">#{ticket.ticketNumber}</span>
                            {hasUnreadMessages(ticket) && (
                              <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                            )}
                          </div>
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
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-gray-500">{formatDateOnly(ticket.createdAt)}</p>
                          {ticket.customer && (
                            <p className="text-xs text-gray-400 truncate max-w-[120px]">
                              {(ticket.customer as { profileData?: { firstName?: string }; mobileNumber?: string })?.profileData?.firstName || (ticket.customer as { mobileNumber?: string })?.mobileNumber}
                            </p>
                          )}
                        </div>
                      </Card>
                    </Button>
                  ))}

                  {/* Load More */}
                  {currentPage < totalPages && (
                    <div className="py-3 text-center">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleLoadMore}
                        isLoading={loadingMore}
                        disabled={loadingMore}
                      >
                        {t('admin.showingResults')} {tickets.length} / {totalTickets}
                      </Button>
                    </div>
                  )}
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
              <div className="flex flex-col" style={{ height: 'calc(100vh - 240px)' }}>
                {/* Header */}
                <CardHeader className="border-b border-gray-200 flex-shrink-0">
                  <div className="flex items-start justify-between mb-4">
                    <div className="min-w-0 flex-1 mr-4">
                      <CardTitle className="mb-2 truncate">{selectedTicket.subject}</CardTitle>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm text-gray-500">#{selectedTicket.ticketNumber}</span>
                        <span className="text-gray-300">|</span>
                        <Badge variant={getStatusBadgeVariant(selectedTicket.status)} size="sm">
                          {selectedTicket.status.replace('_', ' ')}
                        </Badge>
                        <Badge variant={getPriorityBadgeVariant(selectedTicket.priority)} size="sm">
                          {selectedTicket.priority}
                        </Badge>
                        {selectedTicket.isSlaBreached && (
                          <Badge variant="error" size="sm">{t('admin.slaBreached')}</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0 flex-wrap">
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
                      <Select
                        value={selectedTicket.priority}
                        onChange={(e) => handleUpdatePriority(e.target.value)}
                        options={[
                          { value: 'LOW', label: t('admin.low') },
                          { value: 'MEDIUM', label: t('admin.medium') },
                          { value: 'HIGH', label: t('admin.high') },
                          { value: 'URGENT', label: t('admin.urgent') },
                        ]}
                        className="w-32"
                      />
                    </div>
                  </div>
                  <div className="text-sm text-gray-600 flex flex-wrap gap-x-4 gap-y-1">
                    <p>{t('admin.created')}: {formatDate(selectedTicket.createdAt)}</p>
                    {selectedTicket.assignedTo && (
                      <p>
                        {t('admin.assignedToLower')}:{' '}
                        {(selectedTicket.assignedTo as { profileData?: { firstName?: string }; mobileNumber?: string })?.profileData?.firstName || (selectedTicket.assignedTo as { mobileNumber?: string })?.mobileNumber}
                      </p>
                    )}
                    {selectedTicket.category && (
                      <p>{t('admin.categoriesTab')}: {selectedTicket.category.name}</p>
                    )}
                  </div>
                  {/* Customer Info */}
                  {selectedTicket.customer && (
                    <div className="mt-3 p-2.5 bg-gray-50 rounded-lg flex items-center gap-4">
                      <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
                        {((selectedTicket.customer as { profileData?: { firstName?: string } })?.profileData?.firstName?.[0] || '?').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {String((selectedTicket.customer as { profileData?: { firstName?: string; lastName?: string } })?.profileData?.firstName ?? '')}{' '}
                          {String((selectedTicket.customer as { profileData?: { lastName?: string } })?.profileData?.lastName ?? '')}
                        </p>
                        {(selectedTicket.customer as { mobileNumber?: string })?.mobileNumber && (
                          <p className="text-xs text-gray-500">{(selectedTicket.customer as { mobileNumber?: string }).mobileNumber}</p>
                        )}
                      </div>
                    </div>
                  )}
                </CardHeader>

                {/* Messages */}
                <CardContent className="flex-1 overflow-y-auto min-h-0">
                  {loadingMessages ? (
                    <div className="space-y-4 py-4">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} variant="text" width="100%" height={60} />
                      ))}
                    </div>
                  ) : messages.length > 0 ? (
                    <div className="space-y-4">
                      {messages.map((msg) => (
                        <Card
                          key={msg.id}
                          className={`${
                            msg.isInternal
                              ? 'bg-yellow-50 border-yellow-200'
                              : msg.senderType === 'ADMIN'
                              ? 'bg-indigo-50 ml-8'
                              : msg.senderType === 'CUSTOMER'
                              ? 'bg-gray-50 mr-8'
                              : 'bg-yellow-50'
                          }`}
                          padding="md"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm">
                                {msg.senderType === 'ADMIN'
                                  ? (msg.adminSender as { profileData?: { firstName?: string } } | undefined)?.profileData?.firstName || t('admin.admin')
                                  : msg.senderType === 'CUSTOMER'
                                  ? (msg.customerSender as { profileData?: { firstName?: string } } | undefined)?.profileData?.firstName || t('admin.customer')
                                  : t('admin.system')}
                              </span>
                              {msg.isInternal && (
                                <Badge variant="warning" size="sm">
                                  {t('admin.internalNote')}
                                </Badge>
                              )}
                            </div>
                            <span className="text-xs text-gray-500">{formatDate(msg.createdAt)}</span>
                          </div>
                          <p className="text-gray-700 text-sm whitespace-pre-wrap">{msg.message}</p>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-sm text-gray-400">
                      {t('admin.noTicketsFound')}
                    </div>
                  )}
                </CardContent>

                {/* Reply Input */}
                <div className="p-4 border-t border-gray-200 flex-shrink-0">
                  {/* Template Quick-Insert */}
                  {responseTemplates.length > 0 && (
                    <div className="mb-3">
                      <Select
                        value={selectedTemplateId}
                        onChange={(e) => handleTemplateInsert(e.target.value)}
                        options={[
                          { value: '', label: t('admin.selectTemplate') },
                          ...responseTemplates.map((tmpl) => ({
                            value: tmpl.id,
                            label: tmpl.name,
                          })),
                        ]}
                      />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        type="textarea"
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        placeholder={t('admin.typeYourReply')}
                        rows={3}
                      />
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="internalNote"
                          checked={isInternalNote}
                          onChange={(e) => setIsInternalNote(e.target.checked)}
                          className="h-4 w-4 text-yellow-600 rounded border-gray-300"
                        />
                        <label htmlFor="internalNote" className="text-sm text-gray-600">
                          {t('admin.internalNote')}
                        </label>
                      </div>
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
              <div className="flex items-center justify-center" style={{ height: 'calc(100vh - 240px)' }}>
                <EmptyState
                  title={t('admin.selectTicketToView')}
                  description={t('admin.selectTicketToViewDescription')}
                />
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'categories' && <CategoriesTab />}

      {activeTab === 'templates' && <TemplatesTab />}

      {activeTab === 'statistics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statistics ? (
            <>
              <StatCard
                title={t('admin.totalTickets')}
                value={statistics.total.toString()}
                icon="📊"
                color="blue"
              />
              <StatCard
                title={t('admin.open')}
                value={statistics.open.toString()}
                icon="📬"
                color="blue"
              />
              <StatCard
                title={t('admin.inProgress')}
                value={statistics.inProgress.toString()}
                icon="⏳"
                color="yellow"
              />
              <StatCard
                title={t('admin.resolved')}
                value={statistics.resolved.toString()}
                icon="✅"
                color="green"
              />
              <StatCard
                title={t('admin.slaBreached')}
                value={statistics.slaBreached.toString()}
                icon="🚨"
                color="purple"
              />
              <StatCard
                title={t('admin.unassigned')}
                value={statistics.unassigned.toString()}
                icon="👤"
                color="yellow"
              />
              <StatCard
                title={t('admin.avgResponseTimeHours')}
                value={`${(statistics.avgResponseTimeHours ?? 0).toFixed(1)} ${t('admin.hours')}`}
                icon="⏱️"
                color="blue"
              />
            </>
          ) : (
            <>
              {Array.from({ length: 7 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
