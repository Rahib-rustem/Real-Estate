import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PersonalAccountService } from './personal-account.service';
import { AdminGuard } from '../admin/guards/admin.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AdminUser, TransactionType, TransactionStatus } from '@apartments/database';

class IssueRefundDto {
  userId: string;
  amount: number;
  reason: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

@ApiTags('admin/personal-accounts')
@Controller('admin/personal-accounts')
@UseGuards(AdminGuard)
@ApiBearerAuth()
export class AdminPersonalAccountController {
  private readonly logger = new Logger(AdminPersonalAccountController.name);

  constructor(private readonly personalAccountService: PersonalAccountService) {}

  @Get('transactions')
  @ApiOperation({ summary: 'Get all transactions (admin)' })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'type', required: false, enum: TransactionType })
  @ApiQuery({ name: 'status', required: false, enum: TransactionStatus })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getAllTransactions(
    @Query('userId') userId?: string,
    @Query('type') type?: TransactionType,
    @Query('status') status?: TransactionStatus,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.personalAccountService.getAllTransactions(
      { userId, type, status },
      limit || 50,
      offset || 0,
    );
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get transaction statistics (admin)' })
  async getTransactionStats() {
    return this.personalAccountService.getTransactionStats();
  }

  @Post('refund')
  @ApiOperation({ summary: 'Issue a refund to user account (admin)' })
  async issueRefund(
    @Body() dto: IssueRefundDto,
    @CurrentUser() admin: AdminUser,
  ) {
    this.logger.log(`Admin ${admin.id} issuing refund of ${dto.amount} AZN to user ${dto.userId}`);

    const transaction = await this.personalAccountService.issueRefund(
      dto.userId,
      dto.amount,
      dto.reason,
      dto.relatedEntityType,
      dto.relatedEntityId,
      admin.id,
    );

    return {
      message: 'Refund issued successfully',
      transaction,
    };
  }

  @Get('user/:userId/balance')
  @ApiOperation({ summary: 'Get user balance (admin)' })
  async getUserBalance(@Query('userId') userId: string) {
    const balance = await this.personalAccountService.getBalance(userId);
    return { userId, balance };
  }
}
