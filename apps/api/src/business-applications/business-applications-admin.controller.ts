import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  BusinessApplicationsService,
  RejectBusinessApplicationDto,
  SendNoteToApplicantDto,
} from './business-applications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../admin/guards/permission.guard';
import { BusinessApplicationStatus } from '@apartments/database';

@ApiTags('admin/business-applications')
@Controller('admin/business-applications')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
@ApiBearerAuth()
export class BusinessApplicationsAdminController {
  constructor(
    private readonly businessApplicationsService: BusinessApplicationsService,
  ) {}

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
    @Body() body: { adminNotes?: string },
  ) {
    return this.businessApplicationsService.approve(id, body.adminNotes);
  }

  @Patch(':id/reject')
  @RequirePermission('business_applications.manage')
  @ApiOperation({ summary: 'Reject a business application (reason required)' })
  async reject(
    @Param('id') id: string,
    @Body() dto: RejectBusinessApplicationDto,
  ) {
    return this.businessApplicationsService.reject(id, dto.rejectReason);
  }

  @Patch(':id/note')
  @RequirePermission('business_applications.manage')
  @ApiOperation({ summary: 'Send independent note to applicant (before approve/reject)' })
  async sendNote(
    @Param('id') id: string,
    @Body() dto: SendNoteToApplicantDto,
  ) {
    return this.businessApplicationsService.sendNote(id, dto.note);
  }
}
