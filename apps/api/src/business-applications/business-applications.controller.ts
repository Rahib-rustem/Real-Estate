import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BusinessApplicationsService, CreateBusinessApplicationDto } from './business-applications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';

@ApiTags('business')
@Controller('business')
export class BusinessApplicationsController {
  private readonly logger = new Logger(BusinessApplicationsController.name);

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
    try {
      return await this.businessApplicationsService.findByUserId(customer.id);
    } catch (err: any) {
      this.logger.error(`Business applications error: ${err?.message}`, err?.stack);
      
      // Check if it's a database table error (migration not run)
      if (err?.message?.includes('relation') && err?.message?.includes('does not exist')) {
        throw new BadRequestException(
          'Business applications table not found. Please run database migrations: npm run db:migrate'
        );
      }
      
      // Re-throw original error if it's already a NestJS exception
      if (err?.status) {
        throw err;
      }
      
      // Wrap other errors
      throw new BadRequestException(
        `Failed to get business applications: ${err?.message || 'Unknown error'}`
      );
    }
  }
}
