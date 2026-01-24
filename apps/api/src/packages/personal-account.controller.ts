import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PersonalAccountService } from './personal-account.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';
import { PaymentMethod, TransactionType } from '@apartments/database';

@ApiTags('personal-account')
@Controller('personal-account')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PersonalAccountController {
  constructor(private readonly personalAccountService: PersonalAccountService) {}

  @Get('balance')
  @ApiOperation({ summary: 'Get personal account balance' })
  async getBalance(@CurrentUser() user: Customer) {
    const balance = await this.personalAccountService.getBalance(user.id);
    const account = await this.personalAccountService.getOrCreateAccount(user.id);
    return {
      balance: parseFloat(account.balance.toString()),
      lastUpdated: account.lastUpdated,
    };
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
    return this.personalAccountService.topUp(
      user.id,
      dto.amount,
      dto.paymentMethod,
      dto.paymentRef,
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
    return this.personalAccountService.getTransactions(
      user.id,
      type,
      limit ? parseInt(limit.toString()) : 50,
      offset ? parseInt(offset.toString()) : 0,
    );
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
}
