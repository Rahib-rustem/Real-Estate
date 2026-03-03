import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, LessThan, Between } from 'typeorm';
import {
  Customer,
  UserActivityLog,
  UserSuspension,
  UserCommunication,
  Listing,
  TransactionEntity,
  ActivityType,
  SuspensionType,
  SuspensionReason,
  CommunicationType,
  CommunicationStatus,
} from '@apartments/database';
import { ListingStatus, TransactionStatus } from '@apartments/shared';
import { AuditLogService } from '../../audit/audit-log.service';
import { AuditModule } from '@apartments/database';

@Injectable()
export class UsersAdminService {
  constructor(
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(UserActivityLog)
    private activityLogRepository: Repository<UserActivityLog>,
    @InjectRepository(UserSuspension)
    private suspensionRepository: Repository<UserSuspension>,
    @InjectRepository(UserCommunication)
    private communicationRepository: Repository<UserCommunication>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    @InjectRepository(TransactionEntity)
    private transactionRepository: Repository<TransactionEntity>,
    private readonly auditLogService: AuditLogService,
  ) {}

  // ==================== USER ACTIVITY LOG ====================

  async logUserActivity(data: {
    customerId: string;
    activityType: ActivityType;
    description?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, unknown>;
  }) {
    const log = this.activityLogRepository.create(data);
    return this.activityLogRepository.save(log);
  }

  async getUserActivityLogs(
    customerId: string,
    filters?: {
      page?: number;
      limit?: number;
      activityType?: ActivityType;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const skip = (page - 1) * limit;

    const queryBuilder = this.activityLogRepository
      .createQueryBuilder('log')
      .where('log.customerId = :customerId', { customerId });

    if (filters?.activityType) {
      queryBuilder.andWhere('log.activityType = :activityType', {
        activityType: filters.activityType,
      });
    }

    if (filters?.startDate && filters?.endDate) {
      queryBuilder.andWhere('log.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }

    queryBuilder.orderBy('log.createdAt', 'DESC').skip(skip).take(limit);

    const [logs, total] = await queryBuilder.getManyAndCount();

    return {
      data: logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ==================== USER STATISTICS ====================

  async getUserStatistics(customerId: string) {
    const customer = await this.customerRepository.findOne({
      where: { id: customerId },
    });

    if (!customer) {
      throw new NotFoundException('User not found');
    }

    // Get listing statistics
    const totalListings = await this.listingRepository.count({
      where: { ownerId: customerId },
    });

    const activeListings = await this.listingRepository.count({
      where: { ownerId: customerId, status: ListingStatus.PUBLISHED },
    });

    const pendingListings = await this.listingRepository.count({
      where: { ownerId: customerId, status: ListingStatus.PENDING },
    });

    const rejectedListings = await this.listingRepository.count({
      where: { ownerId: customerId, status: ListingStatus.REJECTED },
    });

    // Get transaction statistics
    const totalTransactions = await this.transactionRepository.count({
      where: { userId: customerId },
    });

    const completedTransactions = await this.transactionRepository.count({
      where: { userId: customerId, status: TransactionStatus.COMPLETED },
    });

    const totalRevenue = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('SUM(transaction.amount)', 'total')
      .where('transaction.userId = :customerId', { customerId })
      .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
      .getRawOne();

    // Account age
    const accountAgeInDays = Math.floor(
      (new Date().getTime() - new Date(customer.createdAt).getTime()) / (1000 * 60 * 60 * 24),
    );

    // Last activity
    const lastActivity = await this.activityLogRepository.findOne({
      where: { customerId },
      order: { createdAt: 'DESC' },
    });

    return {
      userId: customerId,
      email: customer.profileData?.email || '',
      name:
        customer.profileData?.firstName && customer.profileData?.lastName
          ? `${customer.profileData.firstName} ${customer.profileData.lastName}`
          : customer.profileData?.firstName || customer.mobileNumber,
      tier: customer.tier || 'new',
      accountAge: {
        days: accountAgeInDays,
        createdAt: customer.createdAt,
      },
      lastActive: lastActivity?.createdAt || customer.createdAt,
      listings: {
        total: totalListings,
        active: activeListings,
        pending: pendingListings,
        rejected: rejectedListings,
      },
      transactions: {
        total: totalTransactions,
        completed: completedTransactions,
        revenue: Number(totalRevenue?.total || 0),
      },
      verified: !!customer.verifiedAt,
    };
  }

  // ==================== BAN/SUSPEND FUNCTIONALITY ====================

  async suspendUser(data: {
    customerId: string;
    suspensionType: SuspensionType;
    reason: SuspensionReason;
    reasonDetails?: string;
    startsAt?: Date;
    endsAt?: Date;
    suspendedById: string;
  }) {
    const customer = await this.customerRepository.findOne({
      where: { id: data.customerId },
    });

    if (!customer) {
      throw new NotFoundException('User not found');
    }

    // Check if user already has an active suspension
    const existingSuspension = await this.suspensionRepository.findOne({
      where: {
        customerId: data.customerId,
        isActive: true,
      },
    });

    if (existingSuspension) {
      throw new BadRequestException('User already has an active suspension');
    }

    // Validate suspension dates
    if (data.suspensionType === SuspensionType.TEMPORARY && !data.endsAt) {
      throw new BadRequestException('Temporary suspension requires an end date');
    }

    const suspension = this.suspensionRepository.create({
      ...data,
      startsAt: data.startsAt || new Date(),
    });

    const saved = await this.suspensionRepository.save(suspension);

    await this.auditLogService.logAdminAction({
      adminId: data.suspendedById,
      module: AuditModule.USERS,
      action: 'updated',
      entityType: 'user',
      entityId: data.customerId,
      entityName: customer.mobileNumber,
      actionDescription: `User suspended: ${data.reason}`,
      metadata: {
        suspensionId: saved.id,
        suspensionType: data.suspensionType,
        reason: data.reason,
      },
    });

    // Log the activity
    await this.logUserActivity({
      customerId: data.customerId,
      activityType: ActivityType.ACCOUNT_SUSPENDED,
      description: `Account suspended: ${data.reason}`,
      metadata: {
        suspensionId: saved.id,
        suspensionType: data.suspensionType,
        reason: data.reason,
      },
    });

    return saved;
  }

  async liftSuspension(suspensionId: string, liftedById: string, liftReason?: string) {
    const suspension = await this.suspensionRepository.findOne({
      where: { id: suspensionId },
    });

    if (!suspension) {
      throw new NotFoundException('Suspension not found');
    }

    if (!suspension.isActive) {
      throw new BadRequestException('Suspension is already lifted');
    }

    suspension.isActive = false;
    suspension.liftedById = liftedById;
    suspension.liftedAt = new Date();
    suspension.liftReason = liftReason;

    const updated = await this.suspensionRepository.save(suspension);

    const customer = await this.customerRepository.findOne({
      where: { id: suspension.customerId },
    });
    await this.auditLogService.logAdminAction({
      adminId: liftedById,
      module: AuditModule.USERS,
      action: 'updated',
      entityType: 'user',
      entityId: suspension.customerId,
      entityName: customer?.mobileNumber,
      actionDescription: 'User suspension lifted',
      metadata: { suspensionId, liftReason },
    });

    // Log the activity
    await this.logUserActivity({
      customerId: suspension.customerId,
      activityType: ActivityType.ACCOUNT_UNBANNED,
      description: 'Account suspension lifted',
      metadata: {
        suspensionId,
        liftReason,
      },
    });

    return updated;
  }

  async getUserSuspensions(customerId: string, includeInactive = false) {
    const where: { customerId: string; isActive?: boolean } = { customerId };
    if (!includeInactive) {
      where.isActive = true;
    }

    return this.suspensionRepository.find({
      where,
      relations: ['suspendedBy', 'liftedBy'],
      order: { createdAt: 'DESC' },
    });
  }

  async isUserSuspended(customerId: string): Promise<boolean> {
    const activeSuspension = await this.suspensionRepository.findOne({
      where: {
        customerId,
        isActive: true,
      },
    });

    if (!activeSuspension) {
      return false;
    }

    // Check if temporary suspension has expired
    if (
      activeSuspension.suspensionType === SuspensionType.TEMPORARY &&
      activeSuspension.endsAt &&
      activeSuspension.endsAt < new Date()
    ) {
      // Auto-lift expired suspension
      activeSuspension.isActive = false;
      await this.suspensionRepository.save(activeSuspension);
      return false;
    }

    return true;
  }

  // ==================== COMMUNICATION TOOLS ====================

  async sendCommunication(data: {
    customerId: string;
    type: CommunicationType;
    subject?: string;
    message: string;
    sentById: string;
    templateId?: string;
    metadata?: Record<string, unknown>;
  }) {
    const customer = await this.customerRepository.findOne({
      where: { id: data.customerId },
    });

    if (!customer) {
      throw new NotFoundException('User not found');
    }

    const communication = this.communicationRepository.create({
      ...data,
      status: CommunicationStatus.PENDING,
    });

    const saved = await this.communicationRepository.save(communication);

    await this.auditLogService.logAdminAction({
      adminId: data.sentById,
      module: AuditModule.USERS,
      action: 'updated',
      entityType: 'user',
      entityId: data.customerId,
      entityName: customer.mobileNumber,
      actionDescription: `Communication sent (${data.type}): ${data.subject || data.message.substring(0, 30)}...`,
      metadata: { communicationId: saved.id, type: data.type },
    });

    // TODO: Integrate with actual email/SMS service
    // For now, mark as sent immediately
    saved.status = CommunicationStatus.SENT;
    saved.sentAt = new Date();
    await this.communicationRepository.save(saved);

    // Log the activity
    await this.logUserActivity({
      customerId: data.customerId,
      activityType:
        data.type === CommunicationType.EMAIL ? ActivityType.EMAIL_SENT : ActivityType.SMS_SENT,
      description: `${data.type} sent: ${data.subject || data.message.substring(0, 50)}`,
      metadata: {
        communicationId: saved.id,
        type: data.type,
      },
    });

    return saved;
  }

  async getUserCommunications(
    customerId: string,
    filters?: {
      page?: number;
      limit?: number;
      type?: CommunicationType;
      status?: CommunicationStatus;
    },
  ) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.communicationRepository
      .createQueryBuilder('comm')
      .leftJoinAndSelect('comm.sentBy', 'sentBy')
      .where('comm.customerId = :customerId', { customerId });

    if (filters?.type) {
      queryBuilder.andWhere('comm.type = :type', { type: filters.type });
    }

    if (filters?.status) {
      queryBuilder.andWhere('comm.status = :status', { status: filters.status });
    }

    queryBuilder.orderBy('comm.createdAt', 'DESC').skip(skip).take(limit);

    const [communications, total] = await queryBuilder.getManyAndCount();

    return {
      data: communications,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getCommunicationStatistics() {
    const totalEmails = await this.communicationRepository.count({
      where: { type: CommunicationType.EMAIL },
    });

    const totalSMS = await this.communicationRepository.count({
      where: { type: CommunicationType.SMS },
    });

    const totalInApp = await this.communicationRepository.count({
      where: { type: CommunicationType.IN_APP },
    });

    const sentEmails = await this.communicationRepository.count({
      where: { type: CommunicationType.EMAIL, status: CommunicationStatus.SENT },
    });

    const failedCommunications = await this.communicationRepository.count({
      where: { status: CommunicationStatus.FAILED },
    });

    return {
      total: totalEmails + totalSMS + totalInApp,
      byType: {
        email: totalEmails,
        sms: totalSMS,
        inApp: totalInApp,
      },
      sent: sentEmails,
      failed: failedCommunications,
    };
  }
}
