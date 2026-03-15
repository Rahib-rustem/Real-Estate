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
import {
  BusinessApplicationsService,
  CreateBusinessApplicationDto,
} from './business-applications.service';
import { UpdateMyAgencyDto, UpdateMyComplexDto } from './dto/business-applications.dto';
import { UserPackageService } from '../packages/user-package.service';
import { BalanceService } from '../packages/balance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer, PackageType } from '@apartments/database';
import { getErrorMessage, hasErrorStatus } from '../common/types/errors.types';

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
  async apply(@Body() dto: CreateBusinessApplicationDto, @CurrentUser() customer: Customer) {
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
  async updateMyAgency(@CurrentUser() customer: Customer, @Body() dto: UpdateMyAgencyDto) {
    const agency = await this.businessApplicationsService.getMyAgency(customer.id);
    if (!agency) {
      throw new NotFoundException('Agentlik tapılmadı');
    }
    return this.businessApplicationsService.updateAgency(agency.id, dto, customer.id);
  }

  @Patch('my-complex')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current user residential complex profile' })
  async updateMyComplex(@CurrentUser() customer: Customer, @Body() dto: UpdateMyComplexDto) {
    const complex = await this.businessApplicationsService.getMyComplex(customer.id);
    if (!complex) {
      throw new NotFoundException('Yaşayış kompleksi tapılmadı');
    }
    return this.businessApplicationsService.updateComplex(complex.id, dto, customer.id);
  }

  @Post('activate-trial')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Explicitly activate free trial for an entity' })
  async activateTrial(
    @CurrentUser() customer: Customer,
    @Body() body: { entityType: 'agency' | 'residential_complex'; entityId: string },
  ) {
    const { entityType, entityId } = body;

    if (!entityType || !entityId) {
      throw new BadRequestException('entityType və entityId tələb olunur');
    }

    // Verify ownership
    if (entityType === 'agency') {
      const agency = await this.businessApplicationsService.getMyAgency(customer.id);
      if (!agency || agency.id !== entityId) {
        throw new BadRequestException('Bu agentliyə girişiniz yoxdur');
      }
    } else if (entityType === 'residential_complex') {
      const complex = await this.businessApplicationsService.getMyComplex(customer.id);
      if (!complex || complex.id !== entityId) {
        throw new BadRequestException('Bu kompleksə girişiniz yoxdur');
      }
    } else {
      throw new BadRequestException('Yalnız agentlik və ya yaşayış kompleksi üçün sınaq aktivləşdirilə bilər');
    }

    const trial = await this.businessApplicationsService.ensureTrialOnPublish(entityType, entityId);

    if (!trial.trialEnabled) {
      throw new BadRequestException('Pulsuz sınaq hazırda deaktivdir');
    }

    if (trial.trialExpired) {
      throw new BadRequestException('Sınaq müddəti artıq bitib');
    }

    return {
      message: trial.trialStarted
        ? 'Sınaq paketi uğurla aktivləşdirildi!'
        : 'Sınaq paketi artıq aktivdir',
      trialActive: trial.trialActive,
      trialEndAt: trial.trialEndAt,
      trialListingQuota: trial.trialListingQuota,
    };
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

    // Check if user has a package, active trial, or positive balance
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
    const trialEndAt = await this.userPackageService.getEntityTrialEndAt(
      PackageType.AGENCY,
      agency.id,
    );
    const hasActiveTrial = !!trialEndAt;
    const hasPendingPackage = currentPackage?.status === 'pending';
    const canPublish =
      !!currentPackage ||
      hasActiveTrial ||
      (serviceBalance && Number(serviceBalance.balance) > 0);

    if (!canPublish) {
      // Check if trial was never used (no trialStartAt on entity)
      const agencyEntity = await this.businessApplicationsService.getMyAgency(customer.id);
      const hasTrialAvailable = agencyEntity && !(agencyEntity as any).trialStartAt;

      const response: any = {
        statusCode: 400,
        code: 'NO_PACKAGE',
        message: 'Agentlik səhifəsini dərc etmək üçün paket və ya sınaq aktivləşdirməlisiniz',
        messageAz: hasTrialAvailable
          ? 'Səhifənizi dərc etmək üçün paket aktivləşdirməlisiniz. Pulsuz sınaq paketimiz mövcuddur — heç bir ödəniş və ya kart məlumatı tələb olunmur.'
          : 'Paketinizin müddəti bitib. Yeni paket seçin.',
        hasTrialAvailable: !!hasTrialAvailable,
        hasPendingPackage: false,
      };

      throw new BadRequestException(response);
    }

    // Set agency as active (published) using new flow
    await this.businessApplicationsService.publishEntityByUser(customer.id, 'agency', agency.id);

    // Activate pending packages for this agency
    await this.userPackageService.activatePendingPackagesForEntity(PackageType.AGENCY, agency.id);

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

    // Check if user has a package, active trial, or positive balance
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
    const trialEndAt = await this.userPackageService.getEntityTrialEndAt(
      PackageType.RESIDENTIAL_COMPLEX,
      complex.id,
    );
    const hasActiveTrial = !!trialEndAt;
    const hasPendingPackage = currentPackage?.status === 'pending';
    const canPublish =
      !!currentPackage ||
      hasActiveTrial ||
      (serviceBalance && Number(serviceBalance.balance) > 0);

    if (!canPublish) {
      const complexEntity = await this.businessApplicationsService.getMyComplex(customer.id);
      const hasTrialAvailable = complexEntity && !(complexEntity as any).trialStartAt;

      const response: any = {
        statusCode: 400,
        code: 'NO_PACKAGE',
        message: 'Kompleks səhifəsini dərc etmək üçün paket və ya sınaq aktivləşdirməlisiniz',
        messageAz: hasTrialAvailable
          ? 'Səhifənizi dərc etmək üçün paket aktivləşdirməlisiniz. Pulsuz sınaq paketimiz mövcuddur — heç bir ödəniş və ya kart məlumatı tələb olunmur.'
          : 'Paketinizin müddəti bitib. Yeni paket seçin.',
        hasTrialAvailable: !!hasTrialAvailable,
        hasPendingPackage: false,
      };

      throw new BadRequestException(response);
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

    await this.businessApplicationsService.unpublishEntityByUser(customer.id, 'agency', agency.id);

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
    } catch (err: unknown) {
      const msg = getErrorMessage(err);
      this.logger.error(
        `Business applications error: ${msg}`,
        err instanceof Error ? err.stack : undefined,
      );

      // Check if it's a database table error (migration not run)
      if (msg.includes('relation') && msg.includes('does not exist')) {
        throw new BadRequestException(
          'Business applications table not found. Please run database migrations: npm run db:migrate',
        );
      }

      // Re-throw original error if it's already a NestJS exception
      if (hasErrorStatus(err)) {
        throw err;
      }

      // Wrap other errors
      throw new BadRequestException(`Failed to get business applications: ${msg}`);
    }
  }

  @Get('my-entity/status-history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get entity status history (publish/unpublish events)' })
  async getMyEntityStatusHistory(@CurrentUser() customer: Customer) {
    try {
      return await this.businessApplicationsService.getMyEntityStatusHistory(customer.id);
    } catch (err: unknown) {
      this.logger.warn(
        `getMyEntityStatusHistory failed for user ${customer.id}:`,
        getErrorMessage(err),
      );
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

    const entityType = agency
      ? PackageType.AGENCY
      : complex
        ? PackageType.RESIDENTIAL_COMPLEX
        : null;
    const entityId = agency?.id || complex?.id || null;

    let currentPackage = null;
    let serviceBalance = null;
    let listingBalance = null;

    if (entityType && entityId) {
      // Get current package (active OR pending) so users can see their purchased package immediately
      currentPackage = await this.userPackageService.getCurrentPackage(
        customer.id,
        entityType,
        entityId,
      );
      serviceBalance = await this.balanceService.getOrCreateServiceBalance(
        customer.id,
        entityType,
        entityId,
      );

      if (entityType === PackageType.AGENCY) {
        listingBalance = await this.balanceService.getOrCreateListingBalance(entityId);
      }
    }

    return {
      entity: agency
        ? {
            type: 'agency',
            id: agency.id,
            name: agency.name,
            isActive: agency.isActive,
            entityStatus: (agency as { entityStatus?: string }).entityStatus || 'active',
          }
        : complex
          ? {
              type: 'residential_complex',
              id: complex.id,
              name: complex.name,
              status: complex.status,
              entityStatus: (complex as { entityStatus?: string }).entityStatus || 'active',
            }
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
            daysRemaining:
              currentPackage.status === 'active'
                ? Math.max(
                    0,
                    Math.ceil(
                      (new Date(currentPackage.endDate).getTime() - Date.now()) /
                        (1000 * 60 * 60 * 24),
                    ),
                  )
                : Math.ceil(
                    (new Date(currentPackage.endDate).getTime() -
                      new Date(currentPackage.startDate).getTime()) /
                      (1000 * 60 * 60 * 24),
                  ),
            discountPercent: currentPackage.package?.discountPercent || 0,
            serviceBalanceInitial: currentPackage.serviceBalanceInitial,
            listingBalanceInitial: currentPackage.listingBalanceInitial,
            createdAt: currentPackage.createdAt,
          }
        : null,
      serviceBalance: serviceBalance ? Number(serviceBalance.balance) : 0,
      listingBalance: listingBalance
        ? {
            quota: listingBalance.quota,
            used: listingBalance.used,
            remaining: Math.max(0, listingBalance.quota - listingBalance.used),
          }
        : null,
    };
  }
}
