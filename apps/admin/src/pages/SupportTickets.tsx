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
} from '../lib/api';
import { useToast } from '../contexts/ToastContext';

export function SupportTickets() {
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
      console.error('Failed to load categories:', error);
    }
  };

  const loadStatistics = async () => {
    try {
      const data = await getTicketStatistics();
      setStatistics(data);
    } catch (error: any) {
      console.error('Failed to load statistics:', error);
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
      console.error('Error loading tickets:', error);
      console.error('Error response:', error.response);
      showToast(error.response?.data?.message || 'Failed to load tickets', 'error');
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
      showToast(error.response?.data?.message || 'Failed to load messages', 'error');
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
      showToast(error.response?.data?.message || 'Failed to assign ticket', 'error');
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
      showToast(error.response?.data?.message || 'Failed to update status', 'error');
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
      showToast(error.response?.data?.message || 'Failed to send message', 'error');
    } finally {
      setSendingMessage(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      OPEN: 'bg-blue-100 text-blue-800',
      IN_PROGRESS: 'bg-yellow-100 text-yellow-800',
      WAITING_CUSTOMER: 'bg-purple-100 text-purple-800',
      RESOLVED: 'bg-green-100 text-green-800',
      CLOSED: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      LOW: 'bg-gray-100 text-gray-800',
      MEDIUM: 'bg-blue-100 text-blue-800',
      HIGH: 'bg-orange-100 text-orange-800',
      URGENT: 'bg-red-100 text-red-800',
    };
    return colors[priority] || 'bg-gray-100 text-gray-800';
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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Support Tickets</h1>
          <p className="text-gray-500 mt-1">Manage customer support tickets and communications</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('tickets')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'tickets'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Tickets
          </button>
          <button
            onClick={() => setActiveTab('statistics')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'statistics'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Statistics
          </button>
        </nav>
      </div>

      {activeTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tickets List */}
          <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold mb-4">Filters</h3>
              <div className="space-y-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">All Status</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="WAITING_CUSTOMER">Waiting Customer</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">All Priority</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-y-auto max-h-[600px]">
              {loadingTickets ? (
                <div className="p-8 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : tickets.length > 0 ? (
                tickets.map((ticket) => (
                  <button
                    key={ticket.id}
                    onClick={() => handleSelectTicket(ticket)}
                    className={`w-full text-left p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                      selectedTicket?.id === ticket.id ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900">#{ticket.ticketNumber}</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                    </div>
                    <h4 className="font-medium text-gray-900 mb-1 line-clamp-1">{ticket.subject}</h4>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(ticket.status)}`}>
                        {ticket.status.replace('_', ' ')}
                      </span>
                      {ticket.isSlaBreached && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          SLA Breached
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">{formatDate(ticket.createdAt)}</p>
                  </button>
                ))
              ) : (
                <div className="p-8 text-center">
                  <p className="text-gray-500 mb-2">No tickets found</p>
                  <p className="text-xs text-gray-400">
                    {statistics && statistics.total > 0
                      ? `Total tickets in system: ${statistics.total} (may be filtered out)`
                      : 'Submit a contact form to create a ticket'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Ticket Detail */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200">
            {selectedTicket ? (
              <div className="flex flex-col h-[700px]">
                {/* Header */}
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900 mb-2">{selectedTicket.subject}</h2>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">#{selectedTicket.ticketNumber}</span>
                        <span className="text-gray-300">•</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedTicket.status)}`}>
                          {selectedTicket.status.replace('_', ' ')}
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(selectedTicket.priority)}`}>
                          {selectedTicket.priority}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {!selectedTicket.assignedToId && (
                        <button
                          onClick={handleAssignToMe}
                          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                        >
                          Assign to Me
                        </button>
                      )}
                      <select
                        value={selectedTicket.status}
                        onChange={(e) => handleUpdateStatus(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      >
                        <option value="OPEN">Open</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="WAITING_CUSTOMER">Waiting Customer</option>
                        <option value="RESOLVED">Resolved</option>
                        <option value="CLOSED">Closed</option>
                      </select>
                    </div>
                  </div>
                  <div className="text-sm text-gray-600">
                    <p>Created: {formatDate(selectedTicket.createdAt)}</p>
                    {selectedTicket.assignedTo && (
                      <p>
                        Assigned to:{' '}
                        {selectedTicket.assignedTo.profileData?.firstName || selectedTicket.assignedTo.mobileNumber}
                      </p>
                    )}
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {loadingMessages ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-4 rounded-lg ${
                          msg.senderType === 'ADMIN'
                            ? 'bg-blue-50 ml-8'
                            : msg.senderType === 'CUSTOMER'
                            ? 'bg-gray-50 mr-8'
                            : 'bg-yellow-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">
                            {msg.senderType === 'ADMIN'
                              ? msg.adminSender?.profileData?.firstName || 'Admin'
                              : msg.senderType === 'CUSTOMER'
                              ? msg.customerSender?.profileData?.firstName || 'Customer'
                              : 'System'}
                          </span>
                          <span className="text-xs text-gray-500">{formatDate(msg.createdAt)}</span>
                        </div>
                        <p className="text-gray-700 text-sm whitespace-pre-wrap">{msg.message}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Reply Input */}
                <div className="p-4 border-t border-gray-200">
                  <div className="flex gap-2">
                    <textarea
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      placeholder="Type your reply..."
                      rows={3}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!messageText.trim() || sendingMessage}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed self-end"
                    >
                      {sendingMessage ? 'Sending...' : 'Send'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-[700px] text-gray-500">
                Select a ticket to view details
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'statistics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statistics && (
            <>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="text-sm text-gray-600 mb-1">Total Tickets</div>
                <div className="text-3xl font-bold text-gray-900">{statistics.total}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="text-sm text-gray-600 mb-1">Open</div>
                <div className="text-3xl font-bold text-blue-600">{statistics.open}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="text-sm text-gray-600 mb-1">In Progress</div>
                <div className="text-3xl font-bold text-yellow-600">{statistics.inProgress}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="text-sm text-gray-600 mb-1">Resolved</div>
                <div className="text-3xl font-bold text-green-600">{statistics.resolved}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="text-sm text-gray-600 mb-1">SLA Breached</div>
                <div className="text-3xl font-bold text-red-600">{statistics.slaBreached}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="text-sm text-gray-600 mb-1">Unassigned</div>
                <div className="text-3xl font-bold text-purple-600">{statistics.unassigned}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 md:col-span-2">
                <div className="text-sm text-gray-600 mb-1">Avg Response Time</div>
                <div className="text-3xl font-bold text-gray-900">
                  {statistics.avgResponseTimeHours.toFixed(1)} hours
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
