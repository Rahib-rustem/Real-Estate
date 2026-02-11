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
import { BalanceService } from '../packages/balance.service';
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
    private readonly balanceService: BalanceService,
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

  @Get('my-individual-agent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user approved Fərdi agent (individual agent) application' })
  async getMyIndividualAgent(@CurrentUser() customer: Customer) {
    return this.businessApplicationsService.getApprovedIndividualAgentApplication(customer.id);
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

    // Require a package purchase or positive service balance before publish
    const currentPackage = await this.userPackageService.getCurrentPackage(
      customer.id,
      PackageType.AGENCY,
      agency.id,
    );
    const serviceBalance = await this.balanceService.getServiceBalance(
      customer.id,
      PackageType.AGENCY,
      agency.id,
    );
    let canPublish = !!currentPackage || (serviceBalance && Number(serviceBalance.balance) > 0);
    if (!canPublish) {
      const trial = await this.businessApplicationsService.ensureTrialOnPublish('agency', agency.id);
      if (trial.trialActive) {
        canPublish = true;
      } else if (trial.trialExpired) {
        throw new BadRequestException('Sınaq müddəti bitib. Agentlik səhifəsini dərc etmək üçün paket alın');
      }
    }
    if (!canPublish) {
      throw new BadRequestException('Agentlik səhifəsini dərc etmək üçün paket alın və ya balansınızı artırın');
    }

    // Set agency as active (published) using new flow
    await this.businessApplicationsService.publishEntityByUser(
      customer.id,
      'agency',
      agency.id,
    );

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

    // Require a package purchase or positive service balance before publish
    const currentPackage = await this.userPackageService.getCurrentPackage(
      customer.id,
      PackageType.RESIDENTIAL_COMPLEX,
      complex.id,
    );
    const serviceBalance = await this.balanceService.getServiceBalance(
      customer.id,
      PackageType.RESIDENTIAL_COMPLEX,
      complex.id,
    );
    let canPublish = !!currentPackage || (serviceBalance && Number(serviceBalance.balance) > 0);
    if (!canPublish) {
      const trial = await this.businessApplicationsService.ensureTrialOnPublish('residential_complex', complex.id);
      if (trial.trialActive) {
        canPublish = true;
      } else if (trial.trialExpired) {
        throw new BadRequestException('Sınaq müddəti bitib. Kompleks səhifəsini dərc etmək üçün paket alın');
      }
    }
    if (!canPublish) {
      throw new BadRequestException('Kompleks səhifəsini dərc etmək üçün paket alın və ya balansınızı artırın');
    }

    // Set complex as active (published) using new flow
    await this.businessApplicationsService.publishEntityByUser(
      customer.id,
      'residential_complex',
      complex.id,
    );

    // Activate pending packages for this complex
    await this.userPackageService.activatePendingPackagesForEntity(
      PackageType.RESIDENTIAL_COMPLEX,
      complex.id,
    );

    return { message: 'Kompleks səhifəsi yayımlandı', complexId: complex.id };
  }

  @Patch('my-agency/unpublish')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unpublish (disable) agency page' })
  async unpublishMyAgency(@CurrentUser() customer: Customer) {
    const agency = await this.businessApplicationsService.getMyAgency(customer.id);
    if (!agency) {
      throw new NotFoundException('Agentlik tapılmadı');
    }

    await this.businessApplicationsService.unpublishEntityByUser(
      customer.id,
      'agency',
      agency.id,
    );

    return { message: 'Agentlik səhifəsi deaktiv edildi', agencyId: agency.id };
  }

  @Patch('my-complex/unpublish')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unpublish (disable) residential complex page' })
  async unpublishMyComplex(@CurrentUser() customer: Customer) {
    const complex = await this.businessApplicationsService.getMyComplex(customer.id);
    if (!complex) {
      throw new NotFoundException('Yaşayış kompleksi tapılmadı');
    }

    await this.businessApplicationsService.unpublishEntityByUser(
      customer.id,
      'residential_complex',
      complex.id,
    );

    return { message: 'Kompleks səhifəsi deaktiv edildi', complexId: complex.id };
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

  @Get('my-entity/status-history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get entity status history (publish/unpublish events)' })
  async getMyEntityStatusHistory(@CurrentUser() customer: Customer) {
    try {
      return await this.businessApplicationsService.getMyEntityStatusHistory(customer.id);
    } catch (err: any) {
      this.logger.warn(`getMyEntityStatusHistory failed for user ${customer.id}:`, err?.message || err);
      return { events: [], total: 0 };
    }
  }

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get unified business dashboard (entity, package, balances)' })
  async getDashboard(@CurrentUser() customer: Customer) {
    const agency = await this.businessApplicationsService.getMyAgency(customer.id);
    const complex = await this.businessApplicationsService.getMyComplex(customer.id);

    const entityType = agency ? PackageType.AGENCY : complex ? PackageType.RESIDENTIAL_COMPLEX : null;
    const entityId = agency?.id || complex?.id || null;

    let currentPackage = null;
    let serviceBalance = null;
    let listingBalance = null;

    if (entityType && entityId) {
      // Get current package (active OR pending) so users can see their purchased package immediately
      currentPackage = await this.userPackageService.getCurrentPackage(customer.id, entityType, entityId);
      serviceBalance = await this.balanceService.getOrCreateServiceBalance(customer.id, entityType, entityId);

      if (entityType === PackageType.AGENCY) {
        listingBalance = await this.balanceService.getOrCreateListingBalance(entityId);
      }
    }

    return {
      entity: agency
        ? { type: 'agency', id: agency.id, name: agency.name, isActive: agency.isActive, entityStatus: (agency as any).entityStatus || 'active' }
        : complex
        ? { type: 'residential_complex', id: complex.id, name: complex.name, status: complex.status, entityStatus: (complex as any).entityStatus || 'active' }
        : null,
      package: currentPackage
        ? {
            id: currentPackage.id,
            tier: currentPackage.package?.tier,
            name: currentPackage.package?.nameAz || currentPackage.package?.name,
            price: currentPackage.package?.price,
            startDate: currentPackage.startDate,
            endDate: currentPackage.endDate,
            status: currentPackage.status, // Include package status (active/pending)
            daysRemaining: currentPackage.status === 'active'
              ? Math.max(0, Math.ceil((new Date(currentPackage.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
              : Math.ceil((new Date(currentPackage.endDate).getTime() - new Date(currentPackage.startDate).getTime()) / (1000 * 60 * 60 * 24)),
            discountPercent: currentPackage.package?.discountPercent || 0,
            serviceBalanceInitial: currentPackage.serviceBalanceInitial,
            listingBalanceInitial: currentPackage.listingBalanceInitial,
            createdAt: currentPackage.createdAt,
          }
        : null,
      serviceBalance: serviceBalance ? Number(serviceBalance.balance) : 0,
      listingBalance: listingBalance
        ? { quota: listingBalance.quota, used: listingBalance.used, remaining: Math.max(0, listingBalance.quota - listingBalance.used) }
        : null,
    };
  }
}
