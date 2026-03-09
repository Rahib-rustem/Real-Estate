import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AgenciesService, CreateAgencyDto, UpdateAgencyDto } from './agencies.service';
import { AdminSendJoinRequestDto } from './dto/agencies.dto';
import { CacheInvalidationService } from '../common/caching/cache-invalidation.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../admin/guards/permission.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AdminUser } from '@apartments/database';
import { Request as ExpressRequest } from 'express';

@ApiTags('agencies')
@Controller('admin/agencies')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
@ApiBearerAuth()
export class AgenciesController {
  constructor(
    private readonly agenciesService: AgenciesService,
    private readonly cacheInvalidationService: CacheInvalidationService,
  ) {}

  @Post()
  @RequirePermission('agencies.create')
  @ApiOperation({ summary: 'Create a new agency' })
  async create(
    @Body() dto: CreateAgencyDto,
    @CurrentUser() user: AdminUser,
    @Request() request: ExpressRequest,
  ) {
    const result = await this.agenciesService.create(dto, user.id, request);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Get()
  @RequirePermission('agencies.read')
  @ApiOperation({ summary: 'Get all agencies with pagination' })
  async findAll(
    @Query('includeInactive') includeInactive?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) || 1 : 1;
    const limitNum = limit ? Math.min(parseInt(limit, 10) || 12, 100) : 12;
    return this.agenciesService.findAll(
      includeInactive === 'true',
      pageNum,
      limitNum,
      search?.trim(),
    );
  }

  @Get('agents/available')
  @RequirePermission('agencies.read')
  @ApiOperation({ summary: 'Get available agent users (not joined to any agency)' })
  async getAvailableAgents() {
    return this.agenciesService.getAgentUsers(false);
  }

  @Get('agents/search')
  @RequirePermission('agencies.read')
  @ApiOperation({ summary: 'Search agent by mobile number' })
  async searchAgent(@Query('mobileNumber') mobileNumber: string) {
    if (!mobileNumber) {
      return null;
    }
    return this.agenciesService.searchAgentsByMobile(mobileNumber);
  }

  @Get(':id')
  @RequirePermission('agencies.read')
  @ApiOperation({ summary: 'Get agency by ID' })
  async findOne(@Param('id') id: string) {
    return this.agenciesService.findOne(id);
  }

  @Put(':id')
  @RequirePermission('agencies.update')
  @ApiOperation({ summary: 'Update agency' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAgencyDto,
    @CurrentUser() user: AdminUser,
    @Request() request: ExpressRequest,
  ) {
    const result = await this.agenciesService.update(id, dto, user.id, request);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Delete(':id')
  @RequirePermission('agencies.delete')
  @ApiOperation({ summary: 'Delete agency' })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: AdminUser,
    @Request() request: ExpressRequest,
  ) {
    await this.agenciesService.delete(id, user.id, request);
    await this.cacheInvalidationService.invalidate();
    return { message: 'Agency deleted successfully' };
  }

  @Post(':id/members/:customerId')
  @RequirePermission('agencies.update')
  @ApiOperation({ summary: 'Add a member to agency' })
  async addMember(@Param('id') agencyId: string, @Param('customerId') customerId: string) {
    return this.agenciesService.addMember(agencyId, customerId);
  }

  @Delete(':id/members/:customerId')
  @RequirePermission('agencies.update')
  @ApiOperation({ summary: 'Remove a member from agency' })
  async removeMember(@Param('id') agencyId: string, @Param('customerId') customerId: string) {
    await this.agenciesService.removeMember(agencyId, customerId);
    return { message: 'Member removed successfully' };
  }

  @Get(':id/members')
  @RequirePermission('agencies.read')
  @ApiOperation({ summary: 'Get all members of an agency' })
  async getMembers(@Param('id') agencyId: string) {
    return this.agenciesService.getAgencyMembers(agencyId);
  }

  @Post(':id/join-requests')
  @RequirePermission('agencies.update')
  @ApiOperation({ summary: 'Send join request to an agent' })
  async sendJoinRequest(@Param('id') agencyId: string, @Body() body: AdminSendJoinRequestDto) {
    return this.agenciesService.sendJoinRequest(agencyId, body.customerId, body.message);
  }

  @Get(':id/join-requests/pending')
  @RequirePermission('agencies.read')
  @ApiOperation({ summary: 'Get pending join requests for an agency' })
  async getPendingRequests(@Param('id') agencyId: string) {
    return this.agenciesService.getAgencyPendingRequests(agencyId);
  }
}
