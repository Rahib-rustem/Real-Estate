import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PackagesService } from './packages.service';
import { UserPackageService } from './user-package.service';
import { BalanceService } from './balance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';
import { PackageType } from '@apartments/database';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('packages')
@Controller('packages')
export class PackagesController {
  constructor(
    private readonly packagesService: PackagesService,
    private readonly userPackageService: UserPackageService,
    private readonly balanceService: BalanceService,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all available packages (public)' })
  @ApiQuery({ name: 'type', required: false, enum: PackageType })
  async findAll(@Query('type') type?: PackageType) {
    return this.packagesService.findAll(type);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get package by ID (public)' })
  async findOne(@Param('id') id: string) {
    return this.packagesService.findOne(id);
  }

  @Post('purchase')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Purchase a package' })
  async purchasePackage(
    @CurrentUser() user: Customer,
    @Body()
    dto: {
      packageId: string;
      entityType: PackageType;
      entityId: string;
      durationDays?: number; // 30, 60, or 90 (default: 30)
      paymentRef?: string;
    },
  ) {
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
  @ApiOperation({ summary: 'Get active package for entity' })
  @ApiQuery({ name: 'entityType', required: true, enum: PackageType })
  @ApiQuery({ name: 'entityId', required: true })
  async getActivePackage(
    @CurrentUser() user: Customer,
    @Query('entityType') entityType: PackageType,
    @Query('entityId') entityId: string,
  ) {
    return this.userPackageService.getActivePackage(user.id, entityType, entityId);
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
  async getListingBalance(
    @CurrentUser() user: Customer,
    @Query('agencyId') agencyId: string,
  ) {
    await this.userPackageService.verifyAgencyMembership(user.id, agencyId);
    return this.balanceService.getOrCreateListingBalance(agencyId);
  }
}
