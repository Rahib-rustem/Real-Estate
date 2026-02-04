import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AgenciesService } from './agencies.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';

@ApiTags('agency-owner')
@Controller('agencies/my')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AgencyOwnerController {
  constructor(private readonly agenciesService: AgenciesService) {}

  @Get()
  @ApiOperation({ summary: 'Get my agency (as owner)' })
  async getMyAgency(@CurrentUser() customer: Customer) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      return null;
    }
    return agency;
  }

  @Get('members')
  @ApiOperation({ summary: 'Get all members of my agency' })
  async getMembers(@CurrentUser() customer: Customer) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      throw new ForbiddenException('Sizin agentlik yoxdur');
    }
    return this.agenciesService.getAgencyMembers(agency.id);
  }

  @Post('members/invite')
  @ApiOperation({ summary: 'Invite a user to join my agency by phone number' })
  async inviteMember(
    @CurrentUser() customer: Customer,
    @Body() dto: { mobileNumber: string; message?: string },
  ) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      throw new ForbiddenException('Sizin agentlik yoxdur');
    }

    return this.agenciesService.inviteUserByPhone(
      agency.id,
      dto.mobileNumber,
      dto.message,
    );
  }

  @Delete('members/:memberId')
  @ApiOperation({ summary: 'Remove a member from my agency' })
  async removeMember(
    @CurrentUser() customer: Customer,
    @Param('memberId') memberId: string,
  ) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      throw new ForbiddenException('Sizin agentlik yoxdur');
    }

    await this.agenciesService.removeMemberByMemberId(agency.id, memberId);
    return { message: 'Üzv silindi' };
  }

  @Get('pending-invites')
  @ApiOperation({ summary: 'Get pending invitations sent by my agency' })
  async getPendingInvites(@CurrentUser() customer: Customer) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      throw new ForbiddenException('Sizin agentlik yoxdur');
    }

    return this.agenciesService.getAgencyPendingInvitations(agency.id);
  }

  @Delete('pending-invites/:inviteId')
  @ApiOperation({ summary: 'Cancel a pending invitation' })
  async cancelInvite(
    @CurrentUser() customer: Customer,
    @Param('inviteId') inviteId: string,
  ) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      throw new ForbiddenException('Sizin agentlik yoxdur');
    }

    await this.agenciesService.cancelInvitation(agency.id, inviteId);
    return { message: 'Dəvət ləğv edildi' };
  }

  @Get('join-requests')
  @ApiOperation({ summary: 'Get join requests from users wanting to join my agency' })
  async getJoinRequests(@CurrentUser() customer: Customer) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      throw new ForbiddenException('Sizin agentlik yoxdur');
    }

    return this.agenciesService.getAgencyJoinRequests(agency.id);
  }

  @Post('join-requests/:requestId/approve')
  @ApiOperation({ summary: 'Approve a join request from a user' })
  async approveJoinRequest(
    @CurrentUser() customer: Customer,
    @Param('requestId') requestId: string,
  ) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      throw new ForbiddenException('Sizin agentlik yoxdur');
    }

    return this.agenciesService.approveUserJoinRequest(agency.id, requestId);
  }

  @Post('join-requests/:requestId/reject')
  @ApiOperation({ summary: 'Reject a join request from a user' })
  async rejectJoinRequest(
    @CurrentUser() customer: Customer,
    @Param('requestId') requestId: string,
  ) {
    const agency = await this.agenciesService.getAgencyByOwner(customer.id);
    if (!agency) {
      throw new ForbiddenException('Sizin agentlik yoxdur');
    }

    await this.agenciesService.rejectUserJoinRequest(agency.id, requestId);
    return { message: 'Müraciət rədd edildi' };
  }
}
