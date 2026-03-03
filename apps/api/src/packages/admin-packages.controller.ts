import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PackagesService } from './packages.service';
import { UserPackageService } from './user-package.service';
import { BalanceService } from './balance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PackageType, PackageTier } from '@apartments/database';
import { CreatePackageDto, UpdatePackageDto } from './dto';

@ApiTags('admin-packages')
@Controller('admin/packages')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminPackagesController {
  constructor(
    private readonly packagesService: PackagesService,
    private readonly userPackageService: UserPackageService,
    private readonly balanceService: BalanceService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all packages (admin)' })
  async findAll(@Query('type') type?: PackageType) {
    return this.packagesService.findAll(type);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new package (admin)' })
  async create(@Request() req, @Body() data: CreatePackageDto) {
    return this.packagesService.create(data, req.user?.id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update package (admin)' })
  async update(@Request() req, @Param('id') id: string, @Body() data: UpdatePackageDto) {
    return this.packagesService.update(id, data, req.user?.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Deactivate package (admin)' })
  async deactivate(@Request() req, @Param('id') id: string) {
    return this.packagesService.deactivate(id, req.user?.id);
  }

  @Post('initialize')
  @ApiOperation({ summary: 'Initialize packages from definitions (admin)' })
  async initializePackages() {
    await this.packagesService.initializePackages();
    return { message: 'Packages initialized successfully' };
  }

  @Get('user-packages/pending-count')
  @ApiOperation({ summary: 'Get pending user packages count (admin)' })
  async getPendingUserPackagesCount() {
    return { count: await this.userPackageService.getPendingUserPackagesCount() };
  }

  @Get('user-packages')
  @ApiOperation({ summary: 'Get all user package subscriptions (admin)' })
  async getAllUserPackages(
    @Query('userId') userId?: string,
    @Query('entityType') entityType?: PackageType,
    @Query('entityId') entityId?: string,
  ) {
    if (userId) {
      return this.userPackageService.getUserPackages(userId, entityType, entityId);
    }
    return this.userPackageService.findAllUserPackages(entityType);
  }

  @Post('user-packages/:id/activate')
  @ApiOperation({ summary: 'Manually activate a package (admin, skips page check)' })
  async activatePackage(@Request() req, @Param('id') id: string) {
    return this.userPackageService.activatePackage(id, true, req.user?.id);
  }
}
