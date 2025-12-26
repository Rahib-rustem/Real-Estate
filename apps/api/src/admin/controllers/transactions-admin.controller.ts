import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Patch,
} from '@nestjs/common';
import { TransactionsAdminService } from '../services/transactions-admin.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { RefundReason, DisputeReason, DisputeStatus, RefundStatus } from '@apartments/database';

@Controller('admin/transactions')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class TransactionsAdminController {
  constructor(private readonly transactionsAdminService: TransactionsAdminService) {}

  // GET /admin/transactions - Get all transactions with filters
  @Get()
  @RequirePermission('transactions.read')
  async getAllTransactions(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('minAmount') minAmount?: string,
    @Query('maxAmount') maxAmount?: string,
    @Query('customerId') customerId?: string,
    @Query('search') search?: string,
  ) {
    return this.transactionsAdminService.getAllTransactions({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      status,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      minAmount: minAmount ? parseFloat(minAmount) : undefined,
      maxAmount: maxAmount ? parseFloat(maxAmount) : undefined,
      customerId,
      search,
    });
  }

  // GET /admin/transactions/analytics - Get transaction analytics
  @Get('analytics')
  @RequirePermission('transactions.read')
  async getAnalytics(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
    return this.transactionsAdminService.getTransactionAnalytics(
      new Date(startDate),
      new Date(endDate),
    );
  }

  // GET /admin/transactions/failed - Get failed transactions
  @Get('failed')
  @RequirePermission('transactions.read')
  async getFailedTransactions(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.transactionsAdminService.getFailedTransactions(
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
    );
  }

  // POST /admin/transactions/:id/refund - Process refund
  @Post(':id/refund')
  @RequirePermission('transactions.refund')
  async processRefund(
    @Param('id') transactionId: string,
    @Request() req,
    @Body()
    refundData: {
      amount: number;
      reason: RefundReason;
      notes?: string;
    },
  ) {
    return this.transactionsAdminService.processRefund(transactionId, req.user.id, refundData);
  }

  // GET /admin/transactions/refunds - Get all refunds
  @Get('refunds')
  @RequirePermission('transactions.read')
  async getAllRefunds(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: RefundStatus,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.transactionsAdminService.getAllRefunds({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      status,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }

  // GET /admin/transactions/disputes - Get all disputes
  @Get('disputes')
  @RequirePermission('transactions.read')
  async getAllDisputes(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: DisputeStatus,
    @Query('assignedToId') assignedToId?: string,
  ) {
    return this.transactionsAdminService.getAllDisputes({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      status,
      assignedToId,
    });
  }

  // GET /admin/transactions/disputes/stats - Get dispute statistics
  @Get('disputes/stats')
  @RequirePermission('transactions.read')
  async getDisputeStatistics() {
    return this.transactionsAdminService.getDisputeStatistics();
  }

  // POST /admin/transactions/disputes - Create dispute
  @Post('disputes')
  @RequirePermission('transactions.write')
  async createDispute(
    @Body()
    disputeData: {
      transactionId: string;
      customerId: string;
      reason: DisputeReason;
      description: string;
    },
  ) {
    return this.transactionsAdminService.createDispute(disputeData);
  }

  // PATCH /admin/transactions/disputes/:id/assign - Assign dispute
  @Patch('disputes/:id/assign')
  @RequirePermission('transactions.write')
  async assignDispute(@Param('id') disputeId: string, @Request() req) {
    return this.transactionsAdminService.assignDispute(disputeId, req.user.id);
  }

  // PATCH /admin/transactions/disputes/:id/notes - Update dispute notes
  @Patch('disputes/:id/notes')
  @RequirePermission('transactions.write')
  async updateDisputeNotes(@Param('id') disputeId: string, @Body('adminNotes') adminNotes: string) {
    return this.transactionsAdminService.updateDisputeNotes(disputeId, adminNotes);
  }

  // PATCH /admin/transactions/disputes/:id/resolve - Resolve dispute
  @Patch('disputes/:id/resolve')
  @RequirePermission('transactions.write')
  async resolveDispute(
    @Param('id') disputeId: string,
    @Request() req,
    @Body()
    resolution: {
      status: DisputeStatus.RESOLVED | DisputeStatus.REJECTED;
      resolutionNotes: string;
      issueRefund?: boolean;
      refundAmount?: number;
    },
  ) {
    return this.transactionsAdminService.resolveDispute(disputeId, req.user.id, resolution);
  }
}
