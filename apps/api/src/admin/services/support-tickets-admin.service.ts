import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import {
  SupportTicket,
  TicketMessage,
  TicketCategory,
  ResponseTemplate,
  TicketStatus,
  TicketPriority,
  MessageSenderType,
} from '@apartments/database';
import { AuditLogService } from '../../audit/audit-log.service';
import { AuditModule } from '@apartments/database';

@Injectable()
export class SupportTicketsAdminService {
  constructor(
    @InjectRepository(SupportTicket)
    private ticketRepository: Repository<SupportTicket>,
    @InjectRepository(TicketMessage)
    private messageRepository: Repository<TicketMessage>,
    @InjectRepository(TicketCategory)
    private categoryRepository: Repository<TicketCategory>,
    @InjectRepository(ResponseTemplate)
    private templateRepository: Repository<ResponseTemplate>,
    private readonly auditLogService: AuditLogService,
  ) {}

  // Generate unique ticket number
  private async generateTicketNumber(): Promise<string> {
    const count = await this.ticketRepository.count();
    const number = (count + 1).toString().padStart(6, '0');
    return `TKT-${number}`;
  }

  // Calculate SLA due date based on priority
  private calculateSlaDueAt(priority: TicketPriority): Date {
    const now = new Date();
    const hours = {
      [TicketPriority.URGENT]: 4,
      [TicketPriority.HIGH]: 12,
      [TicketPriority.MEDIUM]: 24,
      [TicketPriority.LOW]: 48,
    };
    now.setHours(now.getHours() + hours[priority]);
    return now;
  }

  // Create new ticket
  async createTicket(
    ticketData: {
      subject: string;
      customerId: string;
      categoryId: string;
      priority?: TicketPriority;
      initialMessage: string;
    },
    adminId?: string,
  ) {
    const ticketNumber = await this.generateTicketNumber();
    const priority = ticketData.priority || TicketPriority.MEDIUM;

    const ticket = this.ticketRepository.create({
      ticketNumber,
      subject: ticketData.subject,
      customerId: ticketData.customerId,
      categoryId: ticketData.categoryId,
      priority,
      status: TicketStatus.OPEN,
      slaDueAt: this.calculateSlaDueAt(priority),
    });

    const savedTicket = await this.ticketRepository.save(ticket);

    // Create initial message
    await this.addMessage(savedTicket.id, {
      senderType: MessageSenderType.CUSTOMER,
      senderId: ticketData.customerId,
      message: ticketData.initialMessage,
    });

    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.SUPPORT_TICKETS,
        action: 'created',
        entityType: 'support_ticket',
        entityId: savedTicket.id,
        entityName: savedTicket.ticketNumber,
      });
    }

    return this.getTicketById(savedTicket.id);
  }

  // Get all tickets with filters
  async getAllTickets(filters: {
    page?: number;
    limit?: number;
    status?: TicketStatus;
    priority?: TicketPriority;
    categoryId?: string;
    assignedToId?: string;
    customerId?: string;
    search?: string;
    slaBreached?: boolean;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.ticketRepository
      .createQueryBuilder('ticket')
      .leftJoinAndSelect('ticket.customer', 'customer')
      .leftJoinAndSelect('ticket.category', 'category')
      .leftJoinAndSelect('ticket.assignedTo', 'assignedTo');

    if (filters.status) {
      queryBuilder.andWhere('ticket.status = :status', { status: filters.status });
    }

    if (filters.priority) {
      queryBuilder.andWhere('ticket.priority = :priority', { priority: filters.priority });
    }

    if (filters.categoryId) {
      queryBuilder.andWhere('ticket.categoryId = :categoryId', {
        categoryId: filters.categoryId,
      });
    }

    if (filters.assignedToId) {
      queryBuilder.andWhere('ticket.assignedToId = :assignedToId', {
        assignedToId: filters.assignedToId,
      });
    }

    if (filters.customerId) {
      queryBuilder.andWhere('ticket.customerId = :customerId', {
        customerId: filters.customerId,
      });
    }

    if (filters.slaBreached !== undefined) {
      queryBuilder.andWhere('ticket.isSlaBreached = :slaBreached', {
        slaBreached: filters.slaBreached,
      });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(ticket.ticketNumber LIKE :search OR ticket.subject LIKE :search OR customer.mobileNumber LIKE :search OR customer.profile_data::text LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    queryBuilder.orderBy('ticket.createdAt', 'DESC').skip(skip).take(limit);

    const [tickets, total] = await queryBuilder.getManyAndCount();

    return {
      data: tickets,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Get ticket by ID with messages
  async getTicketById(ticketId: string) {
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId },
      relations: ['customer', 'category', 'assignedTo'],
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    const messages = await this.messageRepository.find({
      where: { ticketId },
      relations: ['customerSender', 'adminSender'],
      order: { createdAt: 'ASC' },
    });

    return {
      ...ticket,
      messages,
    };
  }

  // Assign ticket to admin
  async assignTicket(ticketId: string, adminUserId: string) {
    const ticket = await this.ticketRepository.findOne({ where: { id: ticketId } });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    ticket.assignedToId = adminUserId;

    if (ticket.status === TicketStatus.OPEN) {
      ticket.status = TicketStatus.IN_PROGRESS;
    }

    const saved = await this.ticketRepository.save(ticket);
    await this.auditLogService.logAdminAction({
      adminId: adminUserId,
      module: AuditModule.SUPPORT_TICKETS,
      action: 'updated',
      entityType: 'support_ticket',
      entityId: ticketId,
      entityName: ticket.ticketNumber,
      actionDescription: 'Ticket assigned',
    });
    return saved;
  }

  // Update ticket status
  async updateTicketStatus(ticketId: string, status: TicketStatus, adminUserId?: string) {
    const ticket = await this.ticketRepository.findOne({ where: { id: ticketId } });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    ticket.status = status;

    if (status === TicketStatus.RESOLVED && !ticket.resolvedAt) {
      ticket.resolvedAt = new Date();
    }

    if (status === TicketStatus.CLOSED && !ticket.closedAt) {
      ticket.closedAt = new Date();
    }

    const savedTicket = await this.ticketRepository.save(ticket);

    // Add system message
    if (adminUserId) {
      await this.addMessage(ticketId, {
        senderType: MessageSenderType.SYSTEM,
        message: `Ticket status changed to ${status}`,
      });
      await this.auditLogService.logAdminAction({
        adminId: adminUserId,
        module: AuditModule.SUPPORT_TICKETS,
        action: 'updated',
        entityType: 'support_ticket',
        entityId: ticketId,
        entityName: ticket.ticketNumber,
        actionDescription: `Status changed to ${status}`,
      });
    }

    return savedTicket;
  }

  // Update ticket priority
  async updateTicketPriority(ticketId: string, priority: TicketPriority, adminId?: string) {
    const ticket = await this.ticketRepository.findOne({ where: { id: ticketId } });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    ticket.priority = priority;
    ticket.slaDueAt = this.calculateSlaDueAt(priority);

    const saved = await this.ticketRepository.save(ticket);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.SUPPORT_TICKETS,
        action: 'updated',
        entityType: 'support_ticket',
        entityId: ticketId,
        entityName: ticket.ticketNumber,
        actionDescription: `Priority changed to ${priority}`,
      });
    }
    return saved;
  }

  // Add message to ticket
  async addMessage(
    ticketId: string,
    messageData: {
      senderType: MessageSenderType;
      senderId?: string;
      message: string;
      attachments?: unknown[];
      isInternal?: boolean;
    },
  ) {
    const ticket = await this.ticketRepository.findOne({ where: { id: ticketId } });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    const message = this.messageRepository.create({
      ticketId,
      senderType: messageData.senderType,
      senderId: messageData.senderId,
      message: messageData.message,
      attachments: messageData.attachments,
      isInternal: messageData.isInternal || false,
    });

    const savedMessage = await this.messageRepository.save(message);

    // Update first response time if this is first admin response
    if (messageData.senderType === MessageSenderType.ADMIN && !ticket.firstResponseAt) {
      ticket.firstResponseAt = new Date();
      await this.ticketRepository.save(ticket);
    }

    return savedMessage;
  }

  // Get ticket messages
  async getTicketMessages(ticketId: string, includeInternal: boolean = false) {
    const queryBuilder = this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.customerSender', 'customerSender')
      .leftJoinAndSelect('message.adminSender', 'adminSender')
      .where('message.ticketId = :ticketId', { ticketId });

    if (!includeInternal) {
      queryBuilder.andWhere('message.isInternal = false');
    }

    queryBuilder.orderBy('message.createdAt', 'ASC');

    return queryBuilder.getMany();
  }

  // Mark messages as read
  async markMessagesAsRead(ticketId: string) {
    await this.messageRepository.update({ ticketId, isRead: false }, { isRead: true });
  }

  // Get ticket statistics
  async getTicketStatistics() {
    const total = await this.ticketRepository.count();
    const open = await this.ticketRepository.count({ where: { status: TicketStatus.OPEN } });
    const inProgress = await this.ticketRepository.count({
      where: { status: TicketStatus.IN_PROGRESS },
    });
    const resolved = await this.ticketRepository.count({
      where: { status: TicketStatus.RESOLVED },
    });
    const closed = await this.ticketRepository.count({
      where: { status: TicketStatus.CLOSED },
    });
    const slaBreached = await this.ticketRepository.count({
      where: { isSlaBreached: true },
    });

    // Get unassigned tickets
    const unassigned = await this.ticketRepository.count({
      where: { assignedToId: null, status: In([TicketStatus.OPEN, TicketStatus.IN_PROGRESS]) },
    });

    // Calculate average response time
    const ticketsWithResponse = await this.ticketRepository
      .createQueryBuilder('ticket')
      .where('ticket.firstResponseAt IS NOT NULL')
      .select('AVG(EXTRACT(EPOCH FROM (ticket.firstResponseAt - ticket.createdAt)))', 'avg')
      .getRawOne();

    const avgResponseTimeSeconds = parseFloat(ticketsWithResponse?.avg || '0');
    const avgResponseTimeHours = (avgResponseTimeSeconds / 3600).toFixed(2);

    return {
      total,
      open,
      inProgress,
      resolved,
      closed,
      slaBreached,
      unassigned,
      avgResponseTimeHours: parseFloat(avgResponseTimeHours),
    };
  }

  // Check and update SLA breached status
  async updateSlaBreachedStatus() {
    const tickets = await this.ticketRepository.find({
      where: {
        status: In([TicketStatus.OPEN, TicketStatus.IN_PROGRESS]),
        isSlaBreached: false,
      },
    });

    const now = new Date();
    const breachedTickets = tickets.filter((t) => t.slaDueAt && t.slaDueAt < now);

    for (const ticket of breachedTickets) {
      ticket.isSlaBreached = true;
      await this.ticketRepository.save(ticket);
    }

    return breachedTickets.length;
  }

  // Category Management
  async getAllCategories() {
    return this.categoryRepository.find({
      where: { isActive: true },
      order: { displayOrder: 'ASC' },
    });
  }

  async createCategory(
    categoryData: {
      name: string;
      slug: string;
      description?: string;
      color?: string;
    },
    adminId?: string,
  ) {
    const category = this.categoryRepository.create(categoryData);
    const saved = await this.categoryRepository.save(category);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.SUPPORT_TICKETS,
        action: 'created',
        entityType: 'ticket_category',
        entityId: saved.id,
        entityName: saved.name,
      });
    }
    return saved;
  }

  async updateCategory(categoryId: string, updateData: Partial<TicketCategory>, adminId?: string) {
    const category = await this.categoryRepository.findOne({ where: { id: categoryId } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    Object.assign(category, updateData);
    const saved = await this.categoryRepository.save(category);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.SUPPORT_TICKETS,
        action: 'updated',
        entityType: 'ticket_category',
        entityId: categoryId,
        entityName: saved.name,
      });
    }
    return saved;
  }

  async deleteCategory(categoryId: string, adminId?: string) {
    const category = await this.categoryRepository.findOne({ where: { id: categoryId } });
    if (!category) throw new NotFoundException('Category not found');
    const name = category.name;
    const result = await this.categoryRepository.delete(categoryId);
    if (result.affected === 0) throw new NotFoundException('Category not found');
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.SUPPORT_TICKETS,
        action: 'deleted',
        entityType: 'ticket_category',
        entityId: categoryId,
        entityName: name,
      });
    }
  }

  // Response Template Management
  async getAllTemplates(categoryId?: string) {
    const where: { isActive: boolean; categoryId?: string } = { isActive: true };
    if (categoryId) {
      where.categoryId = categoryId;
    }
    return this.templateRepository.find({
      where,
      relations: ['category', 'createdBy'],
      order: { usageCount: 'DESC' },
    });
  }

  async createTemplate(
    adminUserId: string,
    templateData: {
      name: string;
      slug: string;
      content: string;
      categoryId?: string;
    },
  ) {
    const template = this.templateRepository.create({
      ...templateData,
      createdById: adminUserId,
    });
    const saved = await this.templateRepository.save(template);
    await this.auditLogService.logAdminAction({
      adminId: adminUserId,
      module: AuditModule.SUPPORT_TICKETS,
      action: 'created',
      entityType: 'response_template',
      entityId: saved.id,
      entityName: saved.name,
    });
    return saved;
  }

  async updateTemplate(
    templateId: string,
    updateData: Partial<ResponseTemplate>,
    adminId?: string,
  ) {
    const template = await this.templateRepository.findOne({ where: { id: templateId } });
    if (!template) {
      throw new NotFoundException('Template not found');
    }
    Object.assign(template, updateData);
    const saved = await this.templateRepository.save(template);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.SUPPORT_TICKETS,
        action: 'updated',
        entityType: 'response_template',
        entityId: templateId,
        entityName: saved.name,
      });
    }
    return saved;
  }

  async deleteTemplate(templateId: string, adminId?: string) {
    const template = await this.templateRepository.findOne({ where: { id: templateId } });
    if (!template) throw new NotFoundException('Template not found');
    const name = template.name;
    const result = await this.templateRepository.delete(templateId);
    if (result.affected === 0) throw new NotFoundException('Template not found');
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.SUPPORT_TICKETS,
        action: 'deleted',
        entityType: 'response_template',
        entityId: templateId,
        entityName: name,
      });
    }
  }

  async incrementTemplateUsage(templateId: string) {
    const template = await this.templateRepository.findOne({ where: { id: templateId } });
    if (!template) {
      throw new NotFoundException('Template not found');
    }
    template.usageCount += 1;
    return this.templateRepository.save(template);
  }
}
