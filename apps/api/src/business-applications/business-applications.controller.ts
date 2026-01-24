import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BusinessApplicationsService, CreateBusinessApplicationDto } from './business-applications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';

@ApiTags('business')
@Controller('business')
export class BusinessApplicationsController {
  constructor(
    private readonly businessApplicationsService: BusinessApplicationsService,
  ) {}

  @Post('apply')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a business application' })
  async apply(
    @Body() dto: CreateBusinessApplicationDto,
    @CurrentUser() customer: Customer,
  ) {
    return this.businessApplicationsService.create(dto, customer.id);
  }

  @Get('my-applications')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user business applications' })
  async getMyApplications(@CurrentUser() customer: Customer) {
    return this.businessApplicationsService.findByUserId(customer.id);
  }
}
