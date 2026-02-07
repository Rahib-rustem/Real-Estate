import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { TrialsAdminService } from '../services/trials-admin.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';

@Controller('admin/trials')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class TrialsAdminController {
  constructor(private readonly trialsAdminService: TrialsAdminService) {}

  /**
   * GET /admin/trials
   * Get all trials with filters
   */
  @Get()
  @RequirePermission('listings.read')
  async getAllTrials(
    @Query('type') type?: 'agency' | 'residential_complex',
    @Query('status') status?: 'not_started' | 'active' | 'expired' | 'converted',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.trialsAdminService.getAllTrials({
      type,
      status,
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  /**
   * GET /admin/trials/stats
   * Get trial statistics
   */
  @Get('stats')
  @RequirePermission('listings.read')
  async getTrialStats() {
    return this.trialsAdminService.getTrialStats();
  }

  /**
   * POST /admin/trials/:id/extend
   * Extend trial period
   */
  @Post(':id/extend')
  @RequirePermission('listings.write')
  async extendTrial(
    @Param('id') entityId: string,
    @Body() body: { entityType: 'agency' | 'residential_complex'; additionalDays: number; reason: string },
    @Request() req,
  ) {
    return this.trialsAdminService.extendTrial(
      entityId,
      body.entityType,
      body.additionalDays,
      req.user.id,
      body.reason,
    );
  }

  /**
   * POST /admin/trials/:id/add-quota
   * Add trial quota
   */
  @Post(':id/add-quota')
  @RequirePermission('listings.write')
  async addTrialQuota(
    @Param('id') entityId: string,
    @Body() body: { entityType: 'agency' | 'residential_complex'; additionalQuota: number; reason: string },
    @Request() req,
  ) {
    return this.trialsAdminService.addTrialQuota(
      entityId,
      body.entityType,
      body.additionalQuota,
      req.user.id,
      body.reason,
    );
  }

  /**
   * POST /admin/trials/:id/start
   * Manually start trial
   */
  @Post(':id/start')
  @RequirePermission('listings.write')
  async startTrial(
    @Param('id') entityId: string,
    @Body() body: { entityType: 'agency' | 'residential_complex'; durationDays: number; listingQuota: number },
    @Request() req,
  ) {
    return this.trialsAdminService.startTrial(
      entityId,
      body.entityType,
      body.durationDays,
      body.listingQuota,
      req.user.id,
    );
  }
}
