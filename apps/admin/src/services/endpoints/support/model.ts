

// Domain types colocated with this RTK slice
export interface TicketCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  customerId: string;
  categoryId: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED';
  assignedToId?: string;
  firstResponseAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  slaDueAt?: string;
  isSlaBreached: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  customer?: Record<string, unknown>;
  category?: TicketCategory;
  assignedTo?: Record<string, unknown>;
  messages?: TicketMessage[];
  unreadCount?: number;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderType: 'CUSTOMER' | 'ADMIN' | 'SYSTEM';
  senderId?: string;
  message: string;
  attachments?: Array<{ url: string; fileName: string; fileSize: number; mimeType: string }>;
  isInternal: boolean;
  isRead: boolean;
  createdAt: string;
  customerSender?: Record<string, unknown>;
  adminSender?: Record<string, unknown>;
}

export interface ResponseTemplate {
  id: string;
  name: string;
  slug: string;
  content: string;
  categoryId?: string;
  createdById: string;
  usageCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category?: TicketCategory;
  createdBy?: Record<string, unknown>;
}

export interface TicketStatistics {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  slaBreached: number;
  unassigned: number;
  avgResponseTimeHours: number;
  [key: string]: number;
}
