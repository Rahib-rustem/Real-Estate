import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
  Logger,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PersonalAccountService } from './personal-account.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Customer } from '@apartments/database';
import { PaymentMethod, TransactionType } from '@apartments/database';

@ApiTags('personal-account')
@Controller('personal-account')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PersonalAccountController {
  private readonly logger = new Logger(PersonalAccountController.name);

  constructor(private readonly personalAccountService: PersonalAccountService) {}

  @Get('balance')
  @ApiOperation({ summary: 'Get personal account balance' })
  async getBalance(@CurrentUser() user: Customer) {
    const userId = (user as any)?.id;
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    try {
      const account = await this.personalAccountService.getOrCreateAccount(userId);
      return {
        balance: parseFloat(String(account.balance ?? 0)),
        lastUpdated: account.lastUpdated,
      };
    } catch (err: any) {
      this.logger.error(`Personal account balance error: ${err?.message}`, err?.stack);
      
      // Check if it's a database table error (migration not run)
      if (err?.message?.includes('relation') && err?.message?.includes('does not exist')) {
        throw new BadRequestException(
          'Personal account tables not found. Please run database migrations: npm run db:migrate'
        );
      }
      
      // Re-throw original error if it's already a NestJS exception
      if (err?.status) {
        throw err;
      }
      
      // Wrap other errors
      throw new BadRequestException(
        `Failed to get balance: ${err?.message || 'Unknown error'}`
      );
    }
  }

  @Post('top-up')
  @ApiOperation({ summary: 'Top up personal account' })
  async topUp(
    @CurrentUser() user: Customer,
    @Body()
    dto: {
      amount: number;
      paymentMethod: PaymentMethod;
      paymentRef?: string;
    },
  ) {
    const userId = (user as any)?.id;
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    return this.personalAccountService.topUp(
      userId,
      dto.amount,
      dto.paymentMethod,
      dto.paymentRef,
    );
  }

  @Post('top-up/intent')
  @ApiOperation({ summary: 'Create payment intent for personal account top-up' })
  async createTopUpIntent(
    @CurrentUser() user: Customer,
    @Body()
    dto: {
      amount: number;
      paymentMethod: PaymentMethod;
    },
  ) {
    const userId = (user as any)?.id;
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    return this.personalAccountService.createTopUpIntent(
      userId,
      dto.amount,
      dto.paymentMethod,
    );
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Get personal account transactions' })
  @ApiQuery({ name: 'type', required: false, enum: TransactionType })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getTransactions(
    @CurrentUser() user: Customer,
    @Query('type') type?: TransactionType,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const userId = (user as any)?.id;
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    try {
      return await this.personalAccountService.getTransactions(
        userId,
        type,
        limit ? parseInt(limit.toString()) : 50,
        offset ? parseInt(offset.toString()) : 0,
      );
    } catch (err: any) {
      this.logger.error(`Personal account transactions error: ${err?.message}`, err?.stack);
      
      // Check if it's a database table error (migration not run)
      if (err?.message?.includes('relation') && err?.message?.includes('does not exist')) {
        throw new BadRequestException(
          'Personal account transactions table not found. Please run database migrations: npm run db:migrate'
        );
      }
      
      // Re-throw original error if it's already a NestJS exception
      if (err?.status) {
        throw err;
      }
      
      // Wrap other errors
      throw new BadRequestException(
        `Failed to get transactions: ${err?.message || 'Unknown error'}`
      );
    }
  }

  @Get('transactions/:id')
  @ApiOperation({ summary: 'Get transaction by ID' })
  async getTransaction(@Param('id') id: string) {
    return this.personalAccountService.getTransaction(id);
  }

  @Post('transactions/:id/complete')
  @ApiOperation({ summary: 'Complete a transaction (after payment confirmation)' })
  async completeTransaction(@Param('id') id: string) {
    return this.personalAccountService.completeTransaction(id);
  }

  @Get('transactions/:id/receipt')
  @ApiOperation({ summary: 'Get receipt/invoice for a transaction' })
  async getReceipt(@CurrentUser() user: Customer, @Param('id') id: string) {
    const userId = (user as any)?.id;
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    return this.personalAccountService.generateReceipt(id, userId);
  }

  /**
   * Payment callback - user is redirected here after completing payment on the gateway.
   * Verifies the payment with the gateway and completes the transaction if paid.
   * Then redirects the user back to their cabinet.
   */
  @Get('payment-callback')
  @Public()
  @ApiOperation({ summary: 'Payment gateway callback (redirect after payment)' })
  async paymentCallback(
    @Query('orderId') orderId: string,
    @Query('id') id: string, // Kapital Bank uses 'id' param
    @Query('password') password: string,
    @Query('status') status: string,
    @Res() res: Response,
  ) {
    const effectiveOrderId = orderId || id;
    const cabinetUrl = process.env.PUBLIC_URL || 'http://localhost:9000';

    if (!effectiveOrderId) {
      return res.redirect(`${cabinetUrl}/cabinet?tab=cabinet&payment=error&reason=missing_order`);
    }

    try {
      await this.personalAccountService.verifyAndCompletePayment(
        effectiveOrderId,
        password || '',
      );
      return res.redirect(`${cabinetUrl}/cabinet?tab=cabinet&payment=success`);
    } catch (error: any) {
      this.logger.error(`Payment callback error: ${error.message}`);
      return res.redirect(
        `${cabinetUrl}/cabinet?tab=cabinet&payment=error&reason=${encodeURIComponent(error.message || 'payment_failed')}`,
      );
    }
  }
}
