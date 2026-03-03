import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AdminUser } from '@apartments/database';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  BusinessApplicationsService,
  RejectBusinessApplicationDto,
  SendNoteToApplicantDto,
} from './business-applications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../admin/guards/permission.guard';
import { BusinessApplicationStatus, EntityStatus } from '@apartments/database';
import { ApproveBusinessApplicationDto, LinkEntityDto, UpdateEntityStatusDto } from '../admin/dto';

@ApiTags('admin/business-applications')
@Controller('admin/business-applications')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
@ApiBearerAuth()
export class BusinessApplicationsAdminController {
  constructor(private readonly businessApplicationsService: BusinessApplicationsService) {}

  @Get()
  @RequirePermission('business_applications.read')
  @ApiOperation({ summary: 'Get all business applications' })
  async findAll(@Query('status') status?: BusinessApplicationStatus) {
    return this.businessApplicationsService.findAll(status);
  }

  @Get('pending-count')
  @RequirePermission('business_applications.read')
  @ApiOperation({ summary: 'Get pending applications count' })
  async getPendingCount() {
    return { count: await this.businessApplicationsService.getPendingCount() };
  }

  @Get('unlinked')
  @RequirePermission('business_applications.read')
  @ApiOperation({ summary: 'Get applications that can be linked to entities' })
  async getUnlinkedApplications() {
    return this.businessApplicationsService.getUnlinkedApplications();
  }

  @Get(':id')
  @RequirePermission('business_applications.read')
  @ApiOperation({ summary: 'Get business application by ID' })
  async findOne(@Param('id') id: string) {
    return this.businessApplicationsService.findOne(id);
  }

  @Patch(':id/approve')
  @RequirePermission('business_applications.manage')
  @ApiOperation({ summary: 'Approve a business application' })
  async approve(
    @Param('id') id: string,
    @Body() body: ApproveBusinessApplicationDto,
    @CurrentUser() admin: AdminUser,
  ) {
    return this.businessApplicationsService.approve(id, body.adminNotes, admin.id);
  }

  @Patch(':id/reject')
  @RequirePermission('business_applications.manage')
  @ApiOperation({ summary: 'Reject a business application (reason required)' })
  async reject(
    @Param('id') id: string,
    @Body() dto: RejectBusinessApplicationDto,
    @CurrentUser() admin: AdminUser,
  ) {
    return this.businessApplicationsService.reject(id, dto.rejectReason, admin.id);
  }

  @Patch(':id/note')
  @RequirePermission('business_applications.manage')
  @ApiOperation({ summary: 'Send independent note to applicant (before approve/reject)' })
  async sendNote(@Param('id') id: string, @Body() dto: SendNoteToApplicantDto) {
    return this.businessApplicationsService.sendNote(id, dto.note);
  }

  @Post(':id/link-entity')
  @RequirePermission('business_applications.manage')
  @ApiOperation({ summary: 'Link a business application to an existing entity' })
  async linkToEntity(@Param('id') id: string, @Body() body: LinkEntityDto) {
    return this.businessApplicationsService.linkToEntity(id, body.entityId);
  }

  @Patch('entity/:entityType/:entityId/status')
  @RequirePermission('business_applications.manage')
  @ApiOperation({
    summary: 'Set entity status (draft, pending_review, active, inactive, suspended)',
  })
  async setEntityStatus(
    @Param('entityType') entityType: 'agency' | 'residential_complex',
    @Param('entityId') entityId: string,
    @Body() body: UpdateEntityStatusDto,
    @Request() req: import('express').Request & { user?: { id: string }; admin?: { id: string } },
  ) {
    const adminId = req.user?.id || req.admin?.id;
    await this.businessApplicationsService.setEntityStatus(
      entityType,
      entityId,
      body.status,
      adminId,
    );
    return { success: true, status: body.status };
  }
}
