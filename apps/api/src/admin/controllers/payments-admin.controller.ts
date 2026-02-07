import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { PaymentsAdminService } from '../services/payments-admin.service';

@Controller('admin/payments')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class PaymentsAdminController {
  constructor(private readonly paymentsAdminService: PaymentsAdminService) {}

  @Get('intents')
  @RequirePermission('transactions.read')
  async getPaymentIntents(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('provider') provider?: string,
    @Query('status') status?: string,
    @Query('purpose') purpose?: string,
    @Query('userId') userId?: string,
    @Query('paymentIntentId') paymentIntentId?: string,
  ) {
    return this.paymentsAdminService.getPaymentIntents({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      provider,
      status,
      purpose,
      userId,
      paymentIntentId,
    });
  }

  @Get('webhooks')
  @RequirePermission('transactions.read')
  async getWebhookEvents(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('provider') provider?: string,
    @Query('status') status?: string,
    @Query('eventType') eventType?: string,
    @Query('eventId') eventId?: string,
    @Query('paymentIntentId') paymentIntentId?: string,
  ) {
    return this.paymentsAdminService.getWebhookEvents({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      provider,
      status,
      eventType,
      eventId,
      paymentIntentId,
    });
  }

  @Post('webhooks/:id/replay')
  @RequirePermission('transactions.write')
  async replayWebhook(@Param('id') id: string) {
    return this.paymentsAdminService.replayWebhookEvent(id);
  }
}
