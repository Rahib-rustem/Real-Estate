import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  UseGuards,
  Request,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BusinessApplicationsService, CreateBusinessApplicationDto } from './business-applications.service';
import { UserPackageService } from '../packages/user-package.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer, PackageType } from '@apartments/database';

@ApiTags('business')
@Controller('business')
export class BusinessApplicationsController {
  private readonly logger = new Logger(BusinessApplicationsController.name);

  constructor(
    private readonly businessApplicationsService: BusinessApplicationsService,
    private readonly userPackageService: UserPackageService,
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

  @Get('my-agency')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user agency' })
  async getMyAgency(@CurrentUser() customer: Customer) {
    return this.businessApplicationsService.getMyAgency(customer.id);
  }

  @Get('my-complex')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user residential complex' })
  async getMyComplex(@CurrentUser() customer: Customer) {
    return this.businessApplicationsService.getMyComplex(customer.id);
  }

  @Patch('my-agency')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user agency profile' })
  async updateMyAgency(
    @CurrentUser() customer: Customer,
    @Body() dto: {
      name?: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
      address?: string;
      workingHours?: string;
    },
  ) {
    const agency = await this.businessApplicationsService.getMyAgency(customer.id);
    if (!agency) {
      throw new NotFoundException('Agentlik tapılmadı');
    }
    return this.businessApplicationsService.updateAgency(agency.id, dto);
  }

  @Patch('my-complex')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user residential complex profile' })
  async updateMyComplex(
    @CurrentUser() customer: Customer,
    @Body() dto: {
      name?: string;
      description?: string;
      descriptionAz?: string;
      logoUrl?: string;
      coverImageUrl?: string;
      images?: string[];
      developerName?: string;
      developerDescriptionAz?: string;
      city?: string;
      district?: string;
      address?: string;
      lat?: number;
      lng?: number;
      totalBuildings?: number;
      totalApartments?: number;
      totalFloors?: number;
      elevatorsPerBlock?: number;
      apartmentsPerFloor?: string;
      apartmentTypes?: any[];
      finishType?: string;
      completionYear?: number;
      amenities?: string[];
      features?: string[];
      priceRangeMin?: number;
      priceRangeMax?: number;
      financing?: any;
      contactEmail?: string;
      contactPhone?: string;
      mainOfficeAddress?: string;
      salesOfficeAddress?: string;
      workingHours?: string;
      landmarkNearby?: string;
      locationDescriptionAz?: string;
    },
  ) {
    const complex = await this.businessApplicationsService.getMyComplex(customer.id);
    if (!complex) {
      throw new NotFoundException('Yaşayış kompleksi tapılmadı');
    }
    return this.businessApplicationsService.updateComplex(complex.id, dto);
  }

  @Patch('my-agency/publish')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish agency page and activate pending packages' })
  async publishMyAgency(@CurrentUser() customer: Customer) {
    const agency = await this.businessApplicationsService.getMyAgency(customer.id);
    if (!agency) {
      throw new NotFoundException('Agentlik tapılmadı');
    }

    // Set agency as active (published)
    await this.businessApplicationsService.publishAgency(agency.id);

    // Activate pending packages for this agency
    await this.userPackageService.activatePendingPackagesForEntity(
      PackageType.AGENCY,
      agency.id,
    );

    return { message: 'Agentlik səhifəsi yayımlandı', agencyId: agency.id };
  }

  @Patch('my-complex/publish')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish residential complex page and activate pending packages' })
  async publishMyComplex(@CurrentUser() customer: Customer) {
    const complex = await this.businessApplicationsService.getMyComplex(customer.id);
    if (!complex) {
      throw new NotFoundException('Yaşayış kompleksi tapılmadı');
    }

    // Set complex as active (published)
    await this.businessApplicationsService.publishComplex(complex.id);

    // Activate pending packages for this complex
    await this.userPackageService.activatePendingPackagesForEntity(
      PackageType.RESIDENTIAL_COMPLEX,
      complex.id,
    );

    return { message: 'Kompleks səhifəsi yayımlandı', complexId: complex.id };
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
