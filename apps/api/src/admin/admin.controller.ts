import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('moderation-queue')
  @ApiOperation({ summary: 'Get moderation queue' })
  async getModerationQueue(@Query('status') status?: ListingStatus) {
    // TODO: Check permissions
    return this.adminService.getModerationQueue(status);
  }

  @Post('listings/:id/approve')
  @ApiOperation({ summary: 'Approve a listing' })
  async approveListing(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body('comment') comment?: string,
  ) {
    // TODO: Check approver permission
    return this.adminService.approveListing(id, user.id, comment);
  }

  @Post('listings/:id/reject')
  @ApiOperation({ summary: 'Reject a listing' })
  async rejectListing(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body('reason') reason: string,
  ) {
    // TODO: Check approver permission
    return this.adminService.rejectListing(id, user.id, reason);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get audit logs' })
  async getAuditLogs(
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('limit') limit?: number,
  ) {
    // TODO: Check permissions
    return this.adminService.getAuditLogs(entityType, entityId, limit);
  }
}

