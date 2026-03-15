import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  Query,
  Res,
  Header,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiProduces } from '@nestjs/swagger';
import { PackagesService } from './packages.service';
import { UserPackageService } from './user-package.service';
import { BalanceService } from './balance.service';
import { PersonalAccountService } from './personal-account.service';
import { InvoiceService } from './invoice.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';
import { PackageType } from '@apartments/database';
import {
  PurchasePackageDto,
  TogglePackageAutoRenewDto,
  ServiceBalanceTopUpDto,
  UpgradePackageDto,
} from './dto';
import { Public } from '../auth/decorators/public.decorator';
import { Cache } from '../common/caching/cache.decorator';

@ApiTags('packages')
@Controller('packages')
export class PackagesController {
  constructor(
    private readonly packagesService: PackagesService,
    private readonly userPackageService: UserPackageService,
    private readonly balanceService: BalanceService,
    private readonly personalAccountService: PersonalAccountService,
    private readonly invoiceService: InvoiceService,
  ) {}

  @Get()
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all available packages (public)' })
  @ApiQuery({ name: 'type', required: false, enum: PackageType })
  async findAll(@Query('type') type?: PackageType) {
    return this.packagesService.findAll(type);
  }

  @Get(':id')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get package by ID (public)' })
  async findOne(@Param('id') id: string) {
    return this.packagesService.findOne(id);
  }

  @Post('purchase')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Purchase a package' })
  async purchasePackage(@CurrentUser() user: Customer, @Body() dto: PurchasePackageDto) {
    return this.userPackageService.purchasePackage(
      user.id,
      dto.packageId,
      dto.entityType,
      dto.entityId,
      dto.durationDays,
      dto.paymentRef,
    );
  }

  @Get('my-packages/all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all my packages' })
  @ApiQuery({ name: 'entityType', required: false, enum: PackageType })
  @ApiQuery({ name: 'entityId', required: false })
  async getMyPackages(
    @CurrentUser() user: Customer,
    @Query('entityType') entityType?: PackageType,
    @Query('entityId') entityId?: string,
  ) {
    return this.userPackageService.getUserPackages(user.id, entityType, entityId);
  }

  @Get('my-packages/active')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get active package for entity (ACTIVE status only)' })
  @ApiQuery({ name: 'entityType', required: true, enum: PackageType })
  @ApiQuery({ name: 'entityId', required: true })
  async getActivePackage(
    @CurrentUser() user: Customer,
    @Query('entityType') entityType: PackageType,
    @Query('entityId') entityId: string,
  ) {
    return this.userPackageService.getActivePackage(user.id, entityType, entityId);
  }

  @Get('my-packages/current')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get current package for cabinet (active OR pending)',
    description:
      'Returns the package to display in cabinet: active package if exists, otherwise most recent pending package.',
  })
  @ApiQuery({ name: 'entityType', required: true, enum: PackageType })
  @ApiQuery({ name: 'entityId', required: true })
  async getCurrentPackage(
    @CurrentUser() user: Customer,
    @Query('entityType') entityType: PackageType,
    @Query('entityId') entityId: string,
  ) {
    return this.userPackageService.getCurrentPackage(user.id, entityType, entityId);
  }

  @Get('balance/service')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get service balance' })
  @ApiQuery({ name: 'entityType', required: true, enum: PackageType })
  @ApiQuery({ name: 'entityId', required: true })
  async getServiceBalance(
    @CurrentUser() user: Customer,
    @Query('entityType') entityType: PackageType,
    @Query('entityId') entityId: string,
  ) {
    return this.balanceService.getOrCreateServiceBalance(user.id, entityType, entityId);
  }

  @Get('balance/listing')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get listing balance (for agencies)' })
  @ApiQuery({ name: 'agencyId', required: true })
  async getListingBalance(@CurrentUser() user: Customer, @Query('agencyId') agencyId: string) {
    await this.userPackageService.verifyAgencyMembership(user.id, agencyId);
    return this.balanceService.getOrCreateListingBalance(agencyId);
  }

  @Get('balance/listing/individual-agent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Fərdi agent listing quota (for individual agents)' })
  async getIndividualAgentListingQuota(@CurrentUser() user: Customer) {
    const balance = await this.balanceService.getIndividualAgentListingBalance(user.id);
    if (!balance) {
      return { quota: 0, used: 0, remaining: 0 };
    }
    return {
      quota: balance.quota,
      used: balance.used,
      remaining: Math.max(0, balance.quota - balance.used),
    };
  }

  @Get('balance/listing/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get listing quota status with warning level (for agencies)' })
  @ApiQuery({ name: 'agencyId', required: true })
  async getListingQuotaStatus(@CurrentUser() user: Customer, @Query('agencyId') agencyId: string) {
    await this.userPackageService.verifyAgencyMembership(user.id, agencyId);
    return this.balanceService.getListingQuotaStatus(agencyId);
  }

  @Patch('my-packages/:id/auto-renew')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle auto-renewal for a package' })
  async toggleAutoRenewal(
    @CurrentUser() user: Customer,
    @Param('id') packageId: string,
    @Body() dto: TogglePackageAutoRenewDto,
  ) {
    return this.userPackageService.toggleAutoRenewal(user.id, packageId, dto.autoRenew);
  }

  @Post('my-packages/:id/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel a pending package and refund to personal account' })
  async cancelPendingPackage(
    @CurrentUser() user: Customer,
    @Param('id') packageId: string,
  ) {
    return this.userPackageService.cancelPendingPackage(user.id, packageId);
  }

  @Post('balance/service/top-up')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Top up service balance directly (deducts from personal account)' })
  async topUpServiceBalance(@CurrentUser() user: Customer, @Body() dto: ServiceBalanceTopUpDto) {
    // Verify user has access to the entity
    if (dto.entityType === PackageType.AGENCY) {
      await this.userPackageService.verifyAgencyMembership(user.id, dto.entityId);
    } else if (dto.entityType === PackageType.RESIDENTIAL_COMPLEX) {
      await this.userPackageService.verifyComplexOwnership(user.id, dto.entityId);
    }

    // Atomically deduct from personal account and credit service balance in a single transaction
    return this.balanceService.topUpServiceBalanceAtomic(
      user.id,
      dto.entityType,
      dto.entityId,
      dto.amount,
      (manager, userId, amount, description, relatedEntityType, relatedEntityId) =>
        this.personalAccountService.deductWithManager(
          manager,
          userId,
          amount,
          description,
          relatedEntityType,
          relatedEntityId,
        ),
    );
  }

  @Get('my-packages/:id/upgrade-options')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get upgrade options for current package with pro-rated pricing' })
  async getUpgradeOptions(@CurrentUser() user: Customer, @Param('id') packageId: string) {
    return this.userPackageService.getUpgradeOptions(user.id, packageId);
  }

  @Post('my-packages/:id/upgrade')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upgrade current package to a higher tier (with pro-rated credit)' })
  async upgradePackage(
    @CurrentUser() user: Customer,
    @Param('id') currentPackageId: string,
    @Body() dto: UpgradePackageDto,
  ) {
    return this.userPackageService.upgradePackage(user.id, currentPackageId, dto.newPackageId);
  }

  // ============================================
  // INVOICE ENDPOINTS
  // ============================================

  @Get('invoices')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all user invoices' })
  async getUserInvoices(@CurrentUser() user: Customer) {
    return this.invoiceService.getUserInvoices(user.id);
  }

  @Get('invoices/:transactionId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get invoice data for a transaction' })
  async getInvoiceData(
    @CurrentUser() user: Customer,
    @Param('transactionId') transactionId: string,
  ) {
    return this.invoiceService.generateInvoiceData(transactionId, user.id);
  }

  @Get('invoices/:transactionId/html')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get invoice as HTML (for print/PDF)' })
  @ApiProduces('text/html')
  @Header('Content-Type', 'text/html')
  async getInvoiceHtml(
    @CurrentUser() user: Customer,
    @Param('transactionId') transactionId: string,
    @Res() res: Response,
  ) {
    const html = await this.invoiceService.generateInvoiceHtml(transactionId, user.id);
    res.send(html);
  }

  @Post('invoices/:transactionId/send-email')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send invoice via email' })
  async sendInvoiceEmail(
    @CurrentUser() user: Customer,
    @Param('transactionId') transactionId: string,
  ) {
    await this.invoiceService.sendInvoiceEmail(transactionId, user.id);
    return { success: true, message: 'Qəbz email ünvanına göndərildi' };
  }

  @Get('invoices/package/:userPackageId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get invoice data for a package purchase' })
  async getPackageInvoice(
    @CurrentUser() user: Customer,
    @Param('userPackageId') userPackageId: string,
  ) {
    return this.invoiceService.generatePackageInvoiceData(userPackageId, user.id);
  }
}
