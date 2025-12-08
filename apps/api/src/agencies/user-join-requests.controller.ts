import {
  Controller,
  Get,
  Post,
  Param,
  BadRequestException,
  UseGuards,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AgenciesService } from './agencies.service';
import { ListingsService } from '../listings/listings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';

@ApiTags('users')
@Controller('users/me')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UserJoinRequestsController {
  constructor(
    private readonly agenciesService: AgenciesService,
    @Inject(forwardRef(() => ListingsService))
    private listingsService: ListingsService,
  ) {}

  @Get('join-requests')
  @ApiOperation({ summary: 'Get join requests for current agent user' })
  async getMyJoinRequests(@CurrentUser() customer: Customer) {
    console.log('[UserJoinRequestsController] getMyJoinRequests called for customer:', {
      id: customer.id,
      mobileNumber: customer.mobileNumber,
      userType: customer.userType,
    });

    if (customer.userType !== 'agent') {
      throw new BadRequestException('Only agent users can receive join requests');
    }

    const requests = await this.agenciesService.getAgentJoinRequests(customer.id);
    console.log('[UserJoinRequestsController] Found join requests:', requests.length, requests);
    return requests;
  }

  @Post('join-requests/:requestId/approve')
  @ApiOperation({ summary: 'Approve a join request from an agency' })
  async approveJoinRequest(
    @Param('requestId') requestId: string,
    @CurrentUser() customer: Customer,
  ) {
    if (customer.userType !== 'agent') {
      throw new BadRequestException('Only agent users can approve join requests');
    }
    return this.agenciesService.approveJoinRequest(requestId, customer.id);
  }

  @Post('join-requests/:requestId/reject')
  @ApiOperation({ summary: 'Reject a join request from an agency' })
  async rejectJoinRequest(
    @Param('requestId') requestId: string,
    @CurrentUser() customer: Customer,
  ) {
    if (customer.userType !== 'agent') {
      throw new BadRequestException('Only agent users can reject join requests');
    }
    await this.agenciesService.rejectJoinRequest(requestId, customer.id);
    return { message: 'Join request rejected' };
  }

  @Get('agency')
  @ApiOperation({ summary: "Get current user's agency (if agent and member)" })
  async getMyAgency(@CurrentUser() customer: Customer) {
    if (customer.userType !== 'agent') {
      return null;
    }
    return this.agenciesService.getCustomerAgency(customer.id);
  }
}
