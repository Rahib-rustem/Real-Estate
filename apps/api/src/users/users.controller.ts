import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CustomersService } from './users.service';
import { AgenciesService } from '@/agencies/agencies.service';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@/auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';
import { ProfileData } from '@apartments/shared';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly agenciesService: AgenciesService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current customer profile' })
  async getProfile(@CurrentUser() customer: Customer): Promise<Customer & { agencyId?: string; agencyName?: string }> {
    const agency = await this.agenciesService.getCustomerAgency(customer.id);
    return {
      ...customer,
      agencyId: agency?.id,
      agencyName: agency?.name,
    };
  }

  @Put('me/profile')
  @ApiOperation({ summary: 'Update customer profile' })
  async updateProfile(@CurrentUser() customer: Customer, @Body() profileData: ProfileData): Promise<Customer> {
    return this.customersService.updateProfile(customer.id, profileData);
  }
}
