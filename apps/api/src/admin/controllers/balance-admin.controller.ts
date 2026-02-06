import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { BalanceAdminService } from '../services/balance-admin.service';

@Controller('admin/balances')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class BalanceAdminController {
  constructor(private readonly balanceAdminService: BalanceAdminService) {}

  /**
   * GET /admin/balances/service
   * Get all service balances
   */
  @Get('service')
  @RequirePermission('listings.read')
  async getServiceBalances(
    @Query('userId') userId?: string,
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.balanceAdminService.getServiceBalances({
      userId,
      entityType,
      entityId,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 50,
    });
  }

  /**
   * GET /admin/balances/listing
   * Get all listing balances
   */
  @Get('listing')
  @RequirePermission('listings.read')
  async getListingBalances(
    @Query('agencyId') agencyId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.balanceAdminService.getListingBalances({
      agencyId,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 50,
    });
  }

  /**
   * POST /admin/balances/service/adjust
   * Adjust service balance (credit or debit)
   */
  @Post('service/adjust')
  @RequirePermission('listings.write')
  async adjustServiceBalance(
    @Body() body: {
      userId: string;
      entityType: string;
      entityId: string;
      amount: number;
      reason: string;
    },
    @Request() req,
  ) {
    return this.balanceAdminService.adjustServiceBalance(
      body.userId,
      body.entityType,
      body.entityId,
      body.amount,
      body.reason,
      req.user.id,
    );
  }

  /**
   * POST /admin/balances/listing/adjust
   * Adjust listing balance (add or remove quota)
   */
  @Post('listing/adjust')
  @RequirePermission('listings.write')
  async adjustListingBalance(
    @Body() body: {
      agencyId: string;
      amount: number;
      reason: string;
    },
    @Request() req,
  ) {
    return this.balanceAdminService.adjustListingBalance(
      body.agencyId,
      body.amount,
      body.reason,
      req.user.id,
    );
  }

  /**
   * GET /admin/balances/adjustments
   * Get balance adjustment history
   */
  @Get('adjustments')
  @RequirePermission('listings.read')
  async getBalanceAdjustments(
    @Query('userId') userId?: string,
    @Query('balanceType') balanceType?: 'service' | 'listing',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.balanceAdminService.getBalanceAdjustments({
      userId,
      balanceType,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 50,
    });
  }

  /**
   * GET /admin/balances/stats
   * Get balance statistics
   */
  @Get('stats')
  @RequirePermission('listings.read')
  async getBalanceStats() {
    return this.balanceAdminService.getBalanceStats();
  }
}
