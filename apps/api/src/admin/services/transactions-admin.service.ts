import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, LessThan, MoreThan, DataSource } from 'typeorm';
import {
  TransactionEntity,
  Refund,
  TransactionDispute,
  DisputeStatus,
  RefundStatus,
  RefundReason,
  DisputeReason,
} from '@apartments/database';
import { TransactionStatus } from '@apartments/shared';
import Stripe from 'stripe';

import { AuditLogService } from '../../audit/audit-log.service';
import { AuditModule } from '@apartments/database';
import { getErrorMessage } from '../../common/types/errors.types';

@Injectable()
export class TransactionsAdminService {
  private stripe: Stripe | null = null;

  constructor(
    @InjectRepository(TransactionEntity)
    private transactionRepository: Repository<TransactionEntity>,
    @InjectRepository(Refund)
    private refundRepository: Repository<Refund>,
    @InjectRepository(TransactionDispute)
    private disputeRepository: Repository<TransactionDispute>,
    private readonly dataSource: DataSource,
    private readonly auditLogService: AuditLogService,
  ) {
    if (process.env.STRIPE_SECRET_KEY) {
      this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: '2025-12-15.clover',
      });
    }
  }

  // Get all transactions with filters
  async getAllTransactions(filters: {
    page?: number;
    limit?: number;
    status?: string;
    startDate?: Date;
    endDate?: Date;
    minAmount?: number;
    maxAmount?: number;
    customerId?: string;
    search?: string;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.user', 'user')
      .leftJoinAndSelect('transaction.listing', 'listing');

    // Apply filters
    if (filters.status) {
      queryBuilder.andWhere('transaction.status = :status', { status: filters.status });
    }

    if (filters.startDate && filters.endDate) {
      queryBuilder.andWhere('transaction.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }

    if (filters.minAmount) {
      queryBuilder.andWhere('transaction.amount >= :minAmount', { minAmount: filters.minAmount });
    }

    if (filters.maxAmount) {
      queryBuilder.andWhere('transaction.amount <= :maxAmount', { maxAmount: filters.maxAmount });
    }

    if (filters.customerId) {
      queryBuilder.andWhere('transaction.userId = :userId', {
        userId: filters.customerId,
      });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(transaction.paymentIntentId LIKE :search OR user.mobileNumber LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    queryBuilder.orderBy('transaction.createdAt', 'DESC').skip(skip).take(limit);

    const [transactions, total] = await queryBuilder.getManyAndCount();

    return {
      data: transactions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Get transaction analytics
  async getTransactionAnalytics(startDate: Date, endDate: Date) {
    const transactions = await this.transactionRepository.find({
      where: {
        createdAt: Between(startDate, endDate),
      },
    });

    const totalRevenue = transactions
      .filter((t) => t.status === TransactionStatus.COMPLETED)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalRefunded = await this.refundRepository
      .createQueryBuilder('refund')
      .select('SUM(refund.amount)', 'total')
      .where('refund.status = :status', { status: RefundStatus.COMPLETED })
      .andWhere('refund.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
      .getRawOne();

    const statusBreakdown = transactions.reduce(
      (acc, t) => {
        acc[t.status] = (acc[t.status] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const averageTransactionValue =
      transactions.length > 0
        ? totalRevenue / transactions.filter((t) => t.status === TransactionStatus.COMPLETED).length
        : 0;

    return {
      totalTransactions: transactions.length,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalRefunded: Number(totalRefunded?.total || 0),
      netRevenue: Number((totalRevenue - (totalRefunded?.total || 0)).toFixed(2)),
      averageTransactionValue: Number(averageTransactionValue.toFixed(2)),
      statusBreakdown,
      successRate:
        transactions.length > 0
          ? (
              (transactions.filter((t) => t.status === TransactionStatus.COMPLETED).length /
                transactions.length) *
              100
            ).toFixed(2)
          : 0,
    };
  }

  // Get failed transactions
  async getFailedTransactions(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [transactions, total] = await this.transactionRepository.findAndCount({
      where: { status: TransactionStatus.FAILED },
      relations: ['user', 'listing'],
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data: transactions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Process refund with pessimistic locking to prevent concurrent over-refunding
  async processRefund(
    transactionId: string,
    adminUserId: string,
    refundData: {
      amount: number;
      reason: RefundReason;
      notes?: string;
    },
  ) {
    return this.dataSource.transaction(async (manager) => {
      // Lock the transaction row to prevent concurrent refund operations
      const transaction = await manager.findOne(TransactionEntity, {
        where: { id: transactionId },
        relations: ['user'],
        lock: { mode: 'pessimistic_write' },
      });

      if (!transaction) {
        throw new NotFoundException('Transaction not found');
      }

      // Allow refund on completed transactions or already partially refunded
      if (
        transaction.status !== TransactionStatus.COMPLETED &&
        transaction.status !== TransactionStatus.REFUNDED
      ) {
        throw new BadRequestException('Can only refund completed transactions');
      }

      // Calculate total already refunded (within the same transaction lock scope)
      const existingRefunds = await manager.find(Refund, {
        where: {
          transactionId,
          status: In([RefundStatus.COMPLETED, RefundStatus.PROCESSING]),
        },
      });

      const totalAlreadyRefunded = existingRefunds.reduce((sum, r) => sum + Number(r.amount), 0);
      const remainingRefundable = Number(transaction.amount) - totalAlreadyRefunded;

      if (refundData.amount > remainingRefundable) {
        throw new BadRequestException(
          `Refund amount cannot exceed remaining refundable amount (${remainingRefundable.toFixed(2)} AZN)`,
        );
      }

      // Check if there's a pending refund
      const pendingRefund = existingRefunds.find((r) => r.status === RefundStatus.PROCESSING);
      if (pendingRefund) {
        throw new BadRequestException(
          'Transaction has a pending refund. Please wait for it to complete.',
        );
      }

      // Create refund record
      const refund = manager.create(Refund, {
        transactionId,
        amount: refundData.amount,
        reason: refundData.reason,
        notes: refundData.notes,
        status: RefundStatus.PROCESSING,
        initiatedById: adminUserId,
      });

      await manager.save(refund);

      try {
        if (!this.stripe) {
          throw new Error(
            'Stripe is not configured. Please set STRIPE_SECRET_KEY environment variable.',
          );
        }

        // Process Stripe refund
        const stripeRefund = await this.stripe.refunds.create({
          payment_intent: transaction.paymentIntentId,
          amount: Math.round(refundData.amount * 100), // Convert to cents
        });

        // Update refund with Stripe ID
        refund.stripeRefundId = stripeRefund.id;
        refund.status = RefundStatus.COMPLETED;
        refund.processedAt = new Date();
        await manager.save(refund);

        // Update transaction status to REFUNDED
        transaction.status = TransactionStatus.REFUNDED;
        await manager.save(transaction);

        await this.auditLogService.logAdminAction({
          adminId: adminUserId,
          module: AuditModule.TRANSACTIONS,
          action: 'updated',
          entityType: 'refund',
          entityId: refund.id,
          actionDescription: `Refund processed: ${refundData.amount} AZN`,
          metadata: { transactionId, amount: refundData.amount, reason: refundData.reason },
        });

        return refund;
      } catch (error: unknown) {
        // Update refund status to failed
        refund.status = RefundStatus.FAILED;
        refund.failureReason = getErrorMessage(error) || 'Unknown error';
        await manager.save(refund);

        throw new BadRequestException(
          `Refund failed: ${getErrorMessage(error) || 'Unknown error'}`,
        );
      }
    });
  }

  // Get all refunds
  async getAllRefunds(filters: {
    page?: number;
    limit?: number;
    status?: RefundStatus;
    startDate?: Date;
    endDate?: Date;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.refundRepository
      .createQueryBuilder('refund')
      .leftJoinAndSelect('refund.transaction', 'transaction')
      .leftJoinAndSelect('transaction.user', 'user')
      .leftJoinAndSelect('refund.initiatedBy', 'initiatedBy');

    if (filters.status) {
      queryBuilder.andWhere('refund.status = :status', { status: filters.status });
    }

    if (filters.startDate && filters.endDate) {
      queryBuilder.andWhere('refund.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }

    queryBuilder.orderBy('refund.createdAt', 'DESC').skip(skip).take(limit);

    const [refunds, total] = await queryBuilder.getManyAndCount();

    return {
      data: refunds,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Create dispute
  async createDispute(
    disputeData: {
      transactionId: string;
      customerId: string;
      reason: DisputeReason;
      description: string;
    },
    adminId?: string,
  ) {
    const transaction = await this.transactionRepository.findOne({
      where: { id: disputeData.transactionId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const dispute = this.disputeRepository.create({
      ...disputeData,
      status: DisputeStatus.OPEN,
    });

    const saved = await this.disputeRepository.save(dispute);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.TRANSACTIONS,
        action: 'created',
        entityType: 'transaction_dispute',
        entityId: saved.id,
        actionDescription: `Dispute created for transaction ${disputeData.transactionId}`,
        metadata: { transactionId: disputeData.transactionId, reason: disputeData.reason },
      });
    }
    return saved;
  }

  // Get all disputes
  async getAllDisputes(filters: {
    page?: number;
    limit?: number;
    status?: DisputeStatus;
    assignedToId?: string;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.disputeRepository
      .createQueryBuilder('dispute')
      .leftJoinAndSelect('dispute.transaction', 'transaction')
      .leftJoinAndSelect('dispute.customer', 'customer')
      .leftJoinAndSelect('dispute.assignedTo', 'assignedTo')
      .leftJoinAndSelect('dispute.resolvedBy', 'resolvedBy');

    if (filters.status) {
      queryBuilder.andWhere('dispute.status = :status', { status: filters.status });
    }

    if (filters.assignedToId) {
      queryBuilder.andWhere('dispute.assignedToId = :assignedToId', {
        assignedToId: filters.assignedToId,
      });
    }

    queryBuilder.orderBy('dispute.createdAt', 'DESC').skip(skip).take(limit);

    const [disputes, total] = await queryBuilder.getManyAndCount();

    return {
      data: disputes,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Assign dispute (only OPEN disputes can be assigned)
  async assignDispute(disputeId: string, adminUserId: string) {
    const dispute = await this.disputeRepository.findOne({ where: { id: disputeId } });

    if (!dispute) {
      throw new NotFoundException('Dispute not found');
    }

    if (dispute.status !== DisputeStatus.OPEN) {
      throw new BadRequestException(
        `Cannot assign dispute in '${dispute.status}' status. Only OPEN disputes can be assigned.`,
      );
    }

    dispute.assignedToId = adminUserId;
    dispute.status = DisputeStatus.INVESTIGATING;

    const saved = await this.disputeRepository.save(dispute);
    await this.auditLogService.logAdminAction({
      adminId: adminUserId,
      module: AuditModule.TRANSACTIONS,
      action: 'updated',
      entityType: 'transaction_dispute',
      entityId: disputeId,
      actionDescription: 'Dispute assigned',
    });
    return saved;
  }

  // Update dispute notes
  async updateDisputeNotes(disputeId: string, adminNotes: string, adminId?: string) {
    const dispute = await this.disputeRepository.findOne({ where: { id: disputeId } });

    if (!dispute) {
      throw new NotFoundException('Dispute not found');
    }

    dispute.adminNotes = adminNotes;
    const saved = await this.disputeRepository.save(dispute);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.TRANSACTIONS,
        action: 'updated',
        entityType: 'transaction_dispute',
        entityId: disputeId,
        actionDescription: 'Dispute notes updated',
      });
    }
    return saved;
  }

  // Resolve dispute
  async resolveDispute(
    disputeId: string,
    adminUserId: string,
    resolution: {
      status: DisputeStatus.RESOLVED | DisputeStatus.REJECTED;
      resolutionNotes: string;
      issueRefund?: boolean;
      refundAmount?: number;
    },
  ) {
    const dispute = await this.disputeRepository.findOne({
      where: { id: disputeId },
      relations: ['transaction'],
    });

    if (!dispute) {
      throw new NotFoundException('Dispute not found');
    }

    // Validate state transition: only OPEN or INVESTIGATING can be resolved/rejected
    if (dispute.status !== DisputeStatus.OPEN && dispute.status !== DisputeStatus.INVESTIGATING) {
      throw new BadRequestException(
        `Cannot resolve dispute in '${dispute.status}' status. Only OPEN or INVESTIGATING disputes can be resolved.`,
      );
    }

    // Validate refund amount doesn't exceed transaction amount
    if (resolution.issueRefund && resolution.refundAmount && dispute.transaction) {
      if (resolution.refundAmount > Number(dispute.transaction.amount)) {
        throw new BadRequestException(
          `Refund amount (${resolution.refundAmount}) cannot exceed transaction amount (${dispute.transaction.amount})`,
        );
      }
    }

    dispute.status = resolution.status;
    dispute.resolutionNotes = resolution.resolutionNotes;
    dispute.resolvedById = adminUserId;
    dispute.resolvedAt = new Date();

    await this.disputeRepository.save(dispute);

    await this.auditLogService.logAdminAction({
      adminId: adminUserId,
      module: AuditModule.TRANSACTIONS,
      action: 'updated',
      entityType: 'transaction_dispute',
      entityId: disputeId,
      actionDescription: `Dispute ${resolution.status}: ${resolution.resolutionNotes}`,
      metadata: { status: resolution.status, issueRefund: resolution.issueRefund },
    });

    // If approved and refund requested, process refund
    if (resolution.status === DisputeStatus.RESOLVED && resolution.issueRefund) {
      await this.processRefund(dispute.transactionId, adminUserId, {
        amount: resolution.refundAmount || Number(dispute.transaction.amount),
        reason: RefundReason.DISPUTE_RESOLUTION,
        notes: `Dispute resolution: ${resolution.resolutionNotes}`,
      });
    }

    return dispute;
  }

  // Get dispute statistics
  async getDisputeStatistics() {
    const totalDisputes = await this.disputeRepository.count();
    const openDisputes = await this.disputeRepository.count({
      where: { status: DisputeStatus.OPEN },
    });
    const investigatingDisputes = await this.disputeRepository.count({
      where: { status: DisputeStatus.INVESTIGATING },
    });
    const resolvedDisputes = await this.disputeRepository.count({
      where: { status: DisputeStatus.RESOLVED },
    });
    const rejectedDisputes = await this.disputeRepository.count({
      where: { status: DisputeStatus.REJECTED },
    });

    return {
      total: totalDisputes,
      open: openDisputes,
      investigating: investigatingDisputes,
      resolved: resolvedDisputes,
      rejected: rejectedDisputes,
    };
  }
}
