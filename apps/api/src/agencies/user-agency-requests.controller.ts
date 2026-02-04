import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AgenciesService } from './agencies.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';

@ApiTags('users')
@Controller('users/me/agency-requests')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UserAgencyRequestsController {
  constructor(private readonly agenciesService: AgenciesService) {}

  @Get('available-agencies')
  @ApiOperation({ summary: 'Browse agencies available to join' })
  @ApiQuery({ name: 'search', required: false, description: 'Search by agency name' })
  async getAvailableAgencies(
    @CurrentUser() customer: Customer,
    @Query('search') search?: string,
  ) {
    return this.agenciesService.getAvailableAgenciesForUser(customer.id, search);
  }

  @Post()
  @ApiOperation({ summary: 'Request to join an agency' })
  async requestToJoin(
    @CurrentUser() customer: Customer,
    @Body() dto: { agencyId: string; message?: string },
  ) {
    return this.agenciesService.userRequestToJoinAgency(
      customer.id,
      dto.agencyId,
      dto.message,
    );
  }

  @Get('my-requests')
  @ApiOperation({ summary: 'Get my pending join requests to agencies' })
  async getMyRequests(@CurrentUser() customer: Customer) {
    return this.agenciesService.getUserPendingRequests(customer.id);
  }

  @Delete(':requestId')
  @ApiOperation({ summary: 'Cancel my join request to an agency' })
  async cancelRequest(
    @CurrentUser() customer: Customer,
    @Param('requestId') requestId: string,
  ) {
    await this.agenciesService.cancelUserJoinRequest(customer.id, requestId);
    return { message: 'Müraciət ləğv edildi' };
  }

  @Post('leave')
  @ApiOperation({ summary: 'Leave current agency' })
  async leaveAgency(@CurrentUser() customer: Customer) {
    await this.agenciesService.leaveAgency(customer.id);
    return { message: 'Agentlikdən ayrıldınız' };
  }
}
