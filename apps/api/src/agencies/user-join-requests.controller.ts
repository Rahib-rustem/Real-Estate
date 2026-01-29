import {
  Controller,
  Get,
  Post,
  Param,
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
  @ApiOperation({ summary: 'Get pending agency join requests for current user' })
  async getMyJoinRequests(@CurrentUser() customer: Customer) {
    console.log('[UserJoinRequestsController] getMyJoinRequests called for customer:', {
      id: customer.id,
      mobileNumber: customer.mobileNumber,
      userType: customer.userType,
    });

    // Any user can now see their join requests
    // They don't need to be an agent - they will become one when they approve
    const requests = await this.agenciesService.getAgentJoinRequests(customer.id);
    console.log('[UserJoinRequestsController] Found join requests:', requests.length);
    return requests;
  }

  @Post('join-requests/:requestId/approve')
  @ApiOperation({ summary: 'Approve a join request from an agency and become an agent' })
  async approveJoinRequest(
    @Param('requestId') requestId: string,
    @CurrentUser() customer: Customer,
  ) {
    console.log('[UserJoinRequestsController] User approving join request:', {
      requestId,
      customerId: customer.id,
      currentUserType: customer.userType,
    });

    // Any user can approve - they will be upgraded to agent automatically
    const result = await this.agenciesService.approveJoinRequest(requestId, customer.id);

    console.log('[UserJoinRequestsController] Join request approved, user is now an agent');
    return result;
  }

  @Post('join-requests/:requestId/reject')
  @ApiOperation({ summary: 'Reject a join request from an agency' })
  async rejectJoinRequest(
    @Param('requestId') requestId: string,
    @CurrentUser() customer: Customer,
  ) {
    console.log('[UserJoinRequestsController] User rejecting join request:', {
      requestId,
      customerId: customer.id,
    });

    // Any user can reject requests sent to them
    await this.agenciesService.rejectJoinRequest(requestId, customer.id);
    return { message: 'Join request rejected' };
  }

  @Get('agency')
  @ApiOperation({ summary: "Get current user's agency (if member)" })
  async getMyAgency(@CurrentUser() customer: Customer) {
    // Return agency for any user who is a member
    return this.agenciesService.getCustomerAgency(customer.id);
  }
}
