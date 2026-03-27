import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, Between, IsNull } from 'typeorm';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, ValidateIf } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  BusinessApplication,
  BusinessApplicationStatus,
  BusinessServiceType,
  EntityStatus,
  Customer,
  Agency,
  AgencyMember,
  ResidentialComplex,
  AdminSetting,
  PackageType,
  AuditModule as AuditModuleEnum,
  AuditAction,
  ActorType,
  CustomerNotificationType,
  CustomerNotificationCategory,
} from '@apartments/database';
import { Cron } from '@nestjs/schedule';
import { UserPackageService } from '../packages/user-package.service';
import { NotificationService } from '../notifications/notification.service';
import { CustomerNotificationService } from '../notifications/customer-notification.service';
import { AuditLogService } from '../audit/audit-log.service';
import { getErrorMessage } from '../common/types/errors.types';

/** Statuses returned by my-applications; rejected are excluded. */
const VISIBLE_TO_USER_STATUSES: BusinessApplicationStatus[] = [
  BusinessApplicationStatus.APPROVED,
  BusinessApplicationStatus.PENDING,
];

type TrialConfig = {
  enabled: boolean;
  durationDays: number;
  agencyListingQuota: number;
  complexListingQuota: number;
};

const DEFAULT_TRIAL_CONFIG: TrialConfig = {
  enabled: true,
  durationDays: 10,
  agencyListingQuota: 15,
  complexListingQuota: 20,
};

export class RejectBusinessApplicationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'İmtina səbəbi mütləq daxil edilməlidir' })
  rejectReason: string;
}

export class SendNoteToApplicantDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'Qeyd boş ola bilməz' })
  note: string;
}

export class CreateBusinessApplicationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  mobileNumber: string;

  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ enum: BusinessServiceType })
  @IsEnum(BusinessServiceType)
  serviceType: BusinessServiceType;

  @ApiProperty({ required: false, description: 'Not required for Fərdi agent (individual_agent)' })
  @ValidateIf((o) => o.serviceType !== BusinessServiceType.INDIVIDUAL_AGENT)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  companyName?: string;
}

@Injectable()
export class BusinessApplicationsService {
  private readonly logger = new Logger(BusinessApplicationsService.name);

  constructor(
    @InjectRepository(BusinessApplication)
    private readonly businessApplicationRepository: Repository<BusinessApplication>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,
    @InjectRepository(AgencyMember)
    private readonly agencyMemberRepository: Repository<AgencyMember>,
    @InjectRepository(ResidentialComplex)
    private readonly residentialComplexRepository: Repository<ResidentialComplex>,
    @InjectRepository(AdminSetting)
    private readonly adminSettingsRepository: Repository<AdminSetting>,
    private readonly notificationService: NotificationService,
    @Inject(forwardRef(() => CustomerNotificationService))
    private readonly customerNotificationService: CustomerNotificationService,
    private readonly auditLogService: AuditLogService,
    @Inject(forwardRef(() => UserPackageService))
    private readonly userPackageService: UserPackageService,
  ) {}

  async create(dto: CreateBusinessApplicationDto, userId?: string): Promise<BusinessApplication> {
    // Check if user already has a pending application
    if (userId) {
      const existing = await this.businessApplicationRepository.findOne({
        where: { userId, status: BusinessApplicationStatus.PENDING },
      });
      if (existing) {
        throw new BadRequestException('Artıq gözləmədə olan müraciətiniz var');
      }
    }

    const application = this.businessApplicationRepository.create({
      ...dto,
      companyName:
        dto.companyName?.trim() ||
        (dto.serviceType === BusinessServiceType.INDIVIDUAL_AGENT
          ? 'Fərdi agent'
          : dto.companyName),
      userId,
      status: BusinessApplicationStatus.PENDING,
    });

    const saved = await this.businessApplicationRepository.save(application);

    // Send notification to user about submission
    if (userId) {
      const displayName =
        dto.serviceType === BusinessServiceType.INDIVIDUAL_AGENT
          ? 'Fərdi agent'
          : dto.companyName?.trim() || 'Biznes';
      await this.customerNotificationService.notifyBusinessRequestSubmitted(userId, displayName);
    }

    return saved;
  }

  private async getTrialConfig(): Promise<TrialConfig> {
    const settings = await this.adminSettingsRepository.findOne({ where: {} });
    const business = (settings as { business?: Record<string, unknown> })?.business || {};
    return {
      enabled:
        typeof business.trialEnabled === 'boolean'
          ? business.trialEnabled
          : DEFAULT_TRIAL_CONFIG.enabled,
      durationDays: Number.isFinite(Number(business.trialDurationDays))
        ? Number(business.trialDurationDays)
        : DEFAULT_TRIAL_CONFIG.durationDays,
      agencyListingQuota: Number.isFinite(Number(business.trialAgencyListingQuota))
        ? Number(business.trialAgencyListingQuota)
        : DEFAULT_TRIAL_CONFIG.agencyListingQuota,
      complexListingQuota: Number.isFinite(Number(business.trialComplexListingQuota))
        ? Number(business.trialComplexListingQuota)
        : DEFAULT_TRIAL_CONFIG.complexListingQuota,
    };
  }

  async ensureTrialOnPublish(
    entityType: 'agency' | 'residential_complex',
    entityId: string,
  ): Promise<{
    trialEnabled: boolean;
    trialActive: boolean;
    trialExpired: boolean;
    trialStarted: boolean;
    trialEndAt?: Date;
    trialListingQuota?: number;
  }> {
    const config = await this.getTrialConfig();
    if (!config.enabled) {
      return { trialEnabled: false, trialActive: false, trialExpired: false, trialStarted: false };
    }

    const now = new Date();
    if (entityType === 'agency') {
      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!agency) {
        throw new NotFoundException('Agentlik tapılmadı');
      }

      if (agency.trialStartAt && agency.trialEndAt) {
        const expired = agency.trialEndAt.getTime() < now.getTime();
        return {
          trialEnabled: true,
          trialActive: !expired,
          trialExpired: expired,
          trialStarted: false,
          trialEndAt: agency.trialEndAt,
          trialListingQuota: agency.trialListingQuota || undefined,
        };
      }

      const endAt = new Date(now);
      endAt.setDate(endAt.getDate() + config.durationDays);
      await this.agencyRepository.update(entityId, {
        trialStartAt: now,
        trialEndAt: endAt,
        trialListingQuota: config.agencyListingQuota,
        trialIsActive: true,
      });

      // Send trial started email
      try {
        if (agency.ownerId) {
          const customer = await this.customerRepository.findOne({ where: { id: agency.ownerId } });
          if (customer?.profileData?.email) {
            await this.notificationService.sendTrialStartedNotification(
              customer.profileData.email,
              agency.name || 'Agentlik',
              'agency',
              endAt,
              config.agencyListingQuota,
            );
          }
        }
      } catch (error: unknown) {
        this.logger.warn(
          `Failed to send trial started email for agency ${entityId}: ${getErrorMessage(error)}`,
        );
      }

      return {
        trialEnabled: true,
        trialActive: true,
        trialExpired: false,
        trialStarted: true,
        trialEndAt: endAt,
        trialListingQuota: config.agencyListingQuota,
      };
    }

    const complex = await this.residentialComplexRepository.findOne({ where: { id: entityId } });
    if (!complex) {
      throw new NotFoundException('Yaşayış kompleksi tapılmadı');
    }

    if (complex.trialStartAt && complex.trialEndAt) {
      const expired = complex.trialEndAt.getTime() < now.getTime();
      return {
        trialEnabled: true,
        trialActive: !expired,
        trialExpired: expired,
        trialStarted: false,
        trialEndAt: complex.trialEndAt,
        trialListingQuota: complex.trialListingQuota || undefined,
      };
    }

    const endAt = new Date(now);
    endAt.setDate(endAt.getDate() + config.durationDays);
    await this.residentialComplexRepository.update(entityId, {
      trialStartAt: now,
      trialEndAt: endAt,
      trialListingQuota: config.complexListingQuota,
      trialIsActive: true,
    });

    // Send trial started email
    try {
      if (complex.ownerId) {
        const customer = await this.customerRepository.findOne({ where: { id: complex.ownerId } });
        if (customer?.profileData?.email) {
          await this.notificationService.sendTrialStartedNotification(
            customer.profileData.email,
            complex.name || 'Yaşayış Kompleksi',
            'residential_complex',
            endAt,
            config.complexListingQuota,
          );
        }
      }
    } catch (error: unknown) {
      this.logger.warn(
        `Failed to send trial started email for complex ${entityId}: ${getErrorMessage(error)}`,
      );
    }

    return {
      trialEnabled: true,
      trialActive: true,
      trialExpired: false,
      trialStarted: true,
      trialEndAt: endAt,
      trialListingQuota: config.complexListingQuota,
    };
  }

  async findAll(status?: BusinessApplicationStatus): Promise<BusinessApplication[]> {
    const where: { status?: BusinessApplicationStatus } = {};
    if (status) {
      where.status = status;
    }

    // Omit relations: ['user'] to avoid JOIN issues; list view uses app fields only.
    return this.businessApplicationRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<BusinessApplication> {
    const application = await this.businessApplicationRepository.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!application) {
      throw new NotFoundException('Müraciət tapılmadı');
    }
    return application;
  }

  /**
   * Returns the user's business applications, excluding rejected.
   * Only approved and pending are visible to the user; rejected do not activate business access.
   */
  async findByUserId(userId: string): Promise<BusinessApplication[]> {
    try {
      return await this.businessApplicationRepository
        .createQueryBuilder('app')
        .where('app.user_id = :userId', { userId })
        .andWhere('app.status IN (:...statuses)', { statuses: VISIBLE_TO_USER_STATUSES })
        .orderBy('app.created_at', 'DESC')
        .getMany();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const stack = err instanceof Error ? err.stack : undefined;
      this.logger.error(`Error in findByUserId: ${message}`, stack);

      if (
        typeof message === 'string' &&
        message.includes('relation') &&
        message.includes('does not exist')
      ) {
        const tableName = message.match(/relation "([^"]+)"/)?.[1] ?? 'unknown';
        this.logger.error(
          `Table '${tableName}' does not exist. Database may need migrations or API server restart.`,
        );
        throw new BadRequestException(
          `Business applications table does not exist (missing: ${tableName}). Please run database migrations: npm run db:migrate. If migrations already ran, restart the API server.`,
        );
      }

      throw err;
    }
  }

  async approve(id: string, adminNotes?: string, adminId?: string): Promise<BusinessApplication> {
    const application = await this.findOne(id);

    if (application.status !== BusinessApplicationStatus.PENDING) {
      throw new BadRequestException('Bu müraciət artıq baxılıb');
    }

    application.status = BusinessApplicationStatus.APPROVED;
    application.adminNotes = adminNotes || null;
    application.reviewedAt = new Date();

    // Update user type and create business entity
    if (application.userId) {
      const customer = await this.customerRepository.findOne({
        where: { id: application.userId },
      });

      if (customer) {
        if (application.serviceType === BusinessServiceType.AGENCY) {
          customer.userType = 'agent';
          await this.customerRepository.save(customer);

          // Auto-create Agency entity with draft status (admin needs to complete details)
          const agency = this.agencyRepository.create({
            name: application.companyName,
            ownerId: application.userId,
            isActive: false,
            entityStatus: EntityStatus.DRAFT, // Admin needs to complete details first
          });
          const savedAgency = await this.agencyRepository.save(agency);

          // Add applicant as agency owner (member)
          const member = this.agencyMemberRepository.create({
            agencyId: savedAgency.id,
            customerId: application.userId,
            isActive: true,
          });
          await this.agencyMemberRepository.save(member);

          // Link the application to the created entity
          application.entityId = savedAgency.id;

          this.logger.log(
            `Created Agency "${savedAgency.name}" (${savedAgency.id}) for user ${application.userId} and linked to application ${application.id}`,
          );
        } else if (application.serviceType === BusinessServiceType.RESIDENTIAL_COMPLEX) {
          customer.userType = 'agent';
          await this.customerRepository.save(customer);

          // Auto-create ResidentialComplex entity with draft status
          const complex = this.residentialComplexRepository.create({
            name: application.companyName,
            ownerId: application.userId,
            status: 'inactive',
            entityStatus: EntityStatus.DRAFT, // Admin needs to complete details first
          });
          const savedComplex = await this.residentialComplexRepository.save(complex);

          // Link the application to the created entity
          application.entityId = savedComplex.id;

          this.logger.log(
            `Created ResidentialComplex "${savedComplex.name}" (${savedComplex.id}) for user ${application.userId} and linked to application ${application.id}`,
          );
        } else if (application.serviceType === BusinessServiceType.INDIVIDUAL_AGENT) {
          // Fərdi agent: no agency, no brand page, no service balance
          customer.userType = 'agent';
          await this.customerRepository.save(customer);
          application.entityId = application.userId; // Link to user (no separate entity)
          this.logger.log(
            `Approved Fərdi agent for user ${application.userId} (application ${application.id})`,
          );
        }
      }
    }

    const savedApplication = await this.businessApplicationRepository.save(application);

    if (adminId) {
      try {
        await this.auditLogService.logAdminAction({
          adminId,
          module: AuditModuleEnum.AGENCIES,
          action: 'approved',
          entityType: 'business_application',
          entityId: id,
          entityName: application.companyName || 'Fərdi agent',
          actionDescription: `Business application approved: ${application.serviceType}`,
          metadata: { serviceType: application.serviceType, entityId: savedApplication.entityId },
        });
      } catch (err) {
        this.logger.warn(`Failed to log business application approval: ${getErrorMessage(err)}`);
      }
    }

    // Send notifications to applicant
    const entityType =
      application.serviceType === BusinessServiceType.AGENCY
        ? 'agency'
        : application.serviceType === BusinessServiceType.RESIDENTIAL_COMPLEX
          ? 'residential_complex'
          : 'individual_agent';
    await this.notificationService.sendBusinessApplicationApprovedNotification(
      savedApplication,
      entityType,
    );

    // Send in-app notification
    if (application.userId) {
      const displayName = application.companyName || 'Fərdi agent';
      await this.customerNotificationService.notifyBusinessRequestApproved(
        application.userId,
        displayName,
        entityType,
      );
    }

    return savedApplication;
  }

  async reject(id: string, rejectReason: string, adminId?: string): Promise<BusinessApplication> {
    if (!rejectReason || !String(rejectReason).trim()) {
      throw new BadRequestException('İmtina səbəbi mütləq daxil edilməlidir');
    }

    const application = await this.findOne(id);

    if (application.status !== BusinessApplicationStatus.PENDING) {
      throw new BadRequestException('Bu müraciət artıq baxılıb');
    }

    application.status = BusinessApplicationStatus.REJECTED;
    application.adminNotes = String(rejectReason).trim();
    application.reviewedAt = new Date();

    const savedApplication = await this.businessApplicationRepository.save(application);

    if (adminId) {
      try {
        await this.auditLogService.logAdminAction({
          adminId,
          module: AuditModuleEnum.AGENCIES,
          action: 'rejected',
          entityType: 'business_application',
          entityId: id,
          entityName: application.companyName || 'Fərdi agent',
          actionDescription: `Business application rejected: ${rejectReason}`,
          metadata: { rejectReason, serviceType: application.serviceType },
        });
      } catch (err) {
        this.logger.warn(`Failed to log business application rejection: ${getErrorMessage(err)}`);
      }
    }

    // Send notifications to applicant
    await this.notificationService.sendBusinessApplicationRejectedNotification(
      savedApplication,
      rejectReason,
    );

    // Send in-app notification
    if (application.userId) {
      await this.customerNotificationService.notifyBusinessRequestRejected(
        application.userId,
        application.companyName || 'Fərdi agent',
        rejectReason,
      );
    }

    return savedApplication;
  }

  async sendNote(id: string, note: string): Promise<BusinessApplication> {
    if (!note || !String(note).trim()) {
      throw new BadRequestException('Qeyd boş ola bilməz');
    }

    const application = await this.findOne(id);

    if (application.status !== BusinessApplicationStatus.PENDING) {
      throw new BadRequestException('Yalnız gözləmədə olan müraciətə qeyd göndərilə bilər');
    }

    application.applicantNote = String(note).trim();
    application.applicantNoteAt = new Date();

    const savedApplication = await this.businessApplicationRepository.save(application);

    // Send notification to applicant
    await this.notificationService.sendBusinessApplicationNoteNotification(savedApplication, note);

    return savedApplication;
  }

  async getPendingCount(): Promise<number> {
    return this.businessApplicationRepository.count({
      where: { status: BusinessApplicationStatus.PENDING },
    });
  }

  async updateAgency(agencyId: string, dto: Partial<Agency>, customerId?: string): Promise<Agency> {
    await this.agencyRepository.update(agencyId, dto);
    const updated = await this.agencyRepository.findOneBy({ id: agencyId });
    if (customerId && updated) {
      try {
        await this.auditLogService.log({
          module: AuditModuleEnum.AGENCIES,
          actorType: ActorType.CUSTOMER,
          actorId: customerId,
          action: AuditAction.UPDATED,
          entityType: 'agency',
          entityId: agencyId,
          entityName: updated.name,
          actionDescription: 'Agency profile updated by owner',
          metadata: { updatedBy: 'owner' },
        });
      } catch (err) {
        this.logger.warn(`Failed to log agency owner update: ${getErrorMessage(err)}`);
      }
    }
    return updated!;
  }

  async updateComplex(
    complexId: string,
    dto: Partial<Omit<ResidentialComplex, 'financing'>> & {
      financing?: Partial<ResidentialComplex['financing']>;
    },
    customerId?: string,
  ): Promise<ResidentialComplex> {
    // Don't allow changing ownerId or status via this method
    delete dto.ownerId;
    delete (dto as Record<string, unknown>).status;
    await this.residentialComplexRepository.update(complexId, dto);
    const updated = await this.residentialComplexRepository.findOneBy({ id: complexId });
    if (customerId && updated) {
      try {
        await this.auditLogService.log({
          module: AuditModuleEnum.RESIDENTIAL_COMPLEXES,
          actorType: ActorType.CUSTOMER,
          actorId: customerId,
          action: AuditAction.UPDATED,
          entityType: 'residential_complex',
          entityId: complexId,
          entityName: updated.name,
          actionDescription: 'Residential complex profile updated by owner',
          metadata: { updatedBy: 'owner' },
        });
      } catch (err) {
        this.logger.warn(`Failed to log complex owner update: ${getErrorMessage(err)}`);
      }
    }
    return updated!;
  }

  async publishAgency(agencyId: string): Promise<void> {
    await this.agencyRepository.update(agencyId, { isActive: true });
    this.logger.log(`Agency ${agencyId} published`);
  }

  async publishComplex(complexId: string): Promise<void> {
    await this.residentialComplexRepository.update(complexId, { status: 'active' });
    this.logger.log(`ResidentialComplex ${complexId} published`);
  }

  async getMyAgency(userId: string): Promise<Agency | null> {
    const member = await this.agencyMemberRepository.findOne({
      where: { customerId: userId, isActive: true },
      relations: ['agency'],
    });
    return member?.agency || null;
  }

  async getMyComplex(userId: string): Promise<ResidentialComplex | null> {
    return this.residentialComplexRepository.findOne({
      where: { ownerId: userId },
    });
  }

  /**
   * Get user's approved Fərdi agent (individual agent) application, if any.
   * Used to show Fərdi agent status in cabinet and for listing/payment flow.
   */
  async getApprovedIndividualAgentApplication(userId: string): Promise<BusinessApplication | null> {
    return this.businessApplicationRepository.findOne({
      where: {
        userId,
        serviceType: BusinessServiceType.INDIVIDUAL_AGENT,
        status: BusinessApplicationStatus.APPROVED,
      },
      order: { reviewedAt: 'DESC' },
    });
  }

  /**
   * Link a business application to an existing entity (Agency or ResidentialComplex)
   * This is the new flow where admin creates entity first, then links it to the application
   */
  async linkToEntity(applicationId: string, entityId: string): Promise<BusinessApplication> {
    const application = await this.findOne(applicationId);

    if (
      application.status !== BusinessApplicationStatus.PENDING &&
      application.status !== BusinessApplicationStatus.APPROVED
    ) {
      throw new BadRequestException(
        'Yalnız gözləmədə və ya təsdiqlənmiş müraciət birləşdirilə bilər',
      );
    }

    if (application.serviceType === BusinessServiceType.INDIVIDUAL_AGENT) {
      throw new BadRequestException('Fərdi agent müraciəti üçün entity birləşdirmə tətbiq olunmur');
    }

    // Verify entity exists and update it
    if (application.serviceType === BusinessServiceType.AGENCY) {
      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!agency) {
        throw new NotFoundException('Agentlik tapılmadı');
      }

      // Set owner if application has userId
      if (application.userId) {
        agency.ownerId = application.userId;
        agency.entityStatus = EntityStatus.PENDING_REVIEW;
        await this.agencyRepository.save(agency);

        // Add user as agency member if not already
        const existingMember = await this.agencyMemberRepository.findOne({
          where: { agencyId: entityId, customerId: application.userId },
        });
        if (!existingMember) {
          const member = this.agencyMemberRepository.create({
            agencyId: entityId,
            customerId: application.userId,
            isActive: true,
          });
          await this.agencyMemberRepository.save(member);
        }

        // Update user type
        await this.customerRepository.update(application.userId, { userType: 'agent' });
      }
    } else if (application.serviceType === BusinessServiceType.RESIDENTIAL_COMPLEX) {
      const complex = await this.residentialComplexRepository.findOne({ where: { id: entityId } });
      if (!complex) {
        throw new NotFoundException('Yaşayış kompleksi tapılmadı');
      }

      // Set owner
      if (application.userId) {
        complex.ownerId = application.userId;
        complex.entityStatus = EntityStatus.PENDING_REVIEW;
        await this.residentialComplexRepository.save(complex);

        // Update user type
        await this.customerRepository.update(application.userId, { userType: 'agent' });
      }
    }

    // Update application
    application.entityId = entityId;
    application.status = BusinessApplicationStatus.APPROVED;
    application.reviewedAt = new Date();
    const savedApplication = await this.businessApplicationRepository.save(application);

    // Notify user that entity is ready for review
    if (application.userId) {
      const entityType =
        application.serviceType === BusinessServiceType.AGENCY ? 'agency' : 'residential_complex';
      await this.customerNotificationService.notifyEntityReadyForReview(
        application.userId,
        application.companyName,
        entityType,
      );
    }

    this.logger.log(`Application ${applicationId} linked to entity ${entityId}`);
    return savedApplication;
  }

  /**
   * Set entity status (Admin action)
   */
  async setEntityStatus(
    entityType: 'agency' | 'residential_complex',
    entityId: string,
    status: EntityStatus,
    adminId?: string,
  ): Promise<void> {
    let entityName = '';
    let previousStatus: EntityStatus | undefined;

    if (entityType === 'agency') {
      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!agency) {
        throw new NotFoundException('Agentlik tapılmadı');
      }
      entityName = agency.name;
      previousStatus = agency.entityStatus;
      agency.entityStatus = status;
      // Sync isActive with entityStatus for backward compatibility
      agency.isActive = status === EntityStatus.ACTIVE;
      await this.agencyRepository.save(agency);
    } else {
      const complex = await this.residentialComplexRepository.findOne({ where: { id: entityId } });
      if (!complex) {
        throw new NotFoundException('Yaşayış kompleksi tapılmadı');
      }
      entityName = complex.name;
      previousStatus = complex.entityStatus;
      complex.entityStatus = status;
      await this.residentialComplexRepository.save(complex);
    }

    // Log to audit if admin ID is provided
    if (adminId) {
      const action =
        status === EntityStatus.ACTIVE ? AuditAction.PUBLISHED : AuditAction.UNPUBLISHED;
      await this.auditLogService.log({
        module:
          entityType === 'agency'
            ? AuditModuleEnum.AGENCIES
            : AuditModuleEnum.RESIDENTIAL_COMPLEXES,
        actorType: ActorType.ADMIN,
        actorId: adminId,
        action: action,
        entityType: entityType,
        entityId: entityId,
        entityName: entityName,
        changes: {
          before: { entityStatus: previousStatus },
          after: { entityStatus: status },
          fields: ['entityStatus'],
        },
      });
    }

    this.logger.log(`Entity ${entityType}/${entityId} status set to ${status}`);
  }

  /**
   * Publish entity (User action - set status to ACTIVE)
   */
  async publishEntityByUser(
    userId: string,
    entityType: 'agency' | 'residential_complex',
    entityId: string,
  ): Promise<void> {
    let entityName = '';

    if (entityType === 'agency') {
      const member = await this.agencyMemberRepository.findOne({
        where: { agencyId: entityId, customerId: userId, isActive: true },
      });
      if (!member) {
        throw new BadRequestException('Bu agentliyə girişiniz yoxdur');
      }

      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!agency) {
        throw new NotFoundException('Agentlik tapılmadı');
      }

      if (
        agency.entityStatus !== EntityStatus.PENDING_REVIEW &&
        agency.entityStatus !== EntityStatus.INACTIVE
      ) {
        throw new BadRequestException('Bu agentlik dərc edilə bilməz');
      }

      entityName = agency.name;
      agency.entityStatus = EntityStatus.ACTIVE;
      agency.isActive = true;
      await this.agencyRepository.save(agency);
    } else {
      const complex = await this.residentialComplexRepository.findOne({
        where: { id: entityId, ownerId: userId },
      });
      if (!complex) {
        throw new BadRequestException('Bu kompleksə girişiniz yoxdur');
      }

      if (
        complex.entityStatus !== EntityStatus.PENDING_REVIEW &&
        complex.entityStatus !== EntityStatus.INACTIVE
      ) {
        throw new BadRequestException('Bu kompleks dərc edilə bilməz');
      }

      entityName = complex.name;
      complex.entityStatus = EntityStatus.ACTIVE;
      complex.status = 'active'; // Also set the construction status
      await this.residentialComplexRepository.save(complex);
    }

    // Log to audit
    await this.auditLogService.log({
      module:
        entityType === 'agency' ? AuditModuleEnum.AGENCIES : AuditModuleEnum.RESIDENTIAL_COMPLEXES,
      actorType: ActorType.CUSTOMER,
      actorId: userId,
      action: AuditAction.PUBLISHED,
      entityType: entityType,
      entityId: entityId,
      entityName: entityName,
      changes: {
        before: { entityStatus: EntityStatus.PENDING_REVIEW },
        after: { entityStatus: EntityStatus.ACTIVE },
        fields: ['entityStatus'],
      },
    });

    // Notify user
    if (userId) {
      await this.customerNotificationService.create({
        customerId: userId,
        type: CustomerNotificationType.ENTITY_PUBLISHED,
        category: CustomerNotificationCategory.BUSINESS,
        titleAz: 'Səhifəniz dərc olundu',
        messageAz: `${entityType === 'agency' ? 'Agentlik' : 'Yaşayış kompleksi'} səhifəniz uğurla dərc olundu və indi saytda görünür.`,
        link: '/cabinet?tab=business',
      });
    }

    this.logger.log(`Entity ${entityType}/${entityId} published by user ${userId}`);
  }

  /**
   * Unpublish/disable entity (User action - set status to INACTIVE)
   */
  async unpublishEntityByUser(
    userId: string,
    entityType: 'agency' | 'residential_complex',
    entityId: string,
  ): Promise<void> {
    let entityName = '';

    if (entityType === 'agency') {
      const member = await this.agencyMemberRepository.findOne({
        where: { agencyId: entityId, customerId: userId, isActive: true },
      });
      if (!member) {
        throw new BadRequestException('Bu agentliyə girişiniz yoxdur');
      }

      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      entityName = agency?.name || '';

      await this.agencyRepository.update(entityId, {
        entityStatus: EntityStatus.INACTIVE,
        isActive: false,
      });
    } else {
      const complex = await this.residentialComplexRepository.findOne({
        where: { id: entityId, ownerId: userId },
      });
      if (!complex) {
        throw new BadRequestException('Bu kompleksə girişiniz yoxdur');
      }

      entityName = complex.name;

      await this.residentialComplexRepository.update(entityId, {
        entityStatus: EntityStatus.INACTIVE,
      });
    }

    // Log to audit
    await this.auditLogService.log({
      module:
        entityType === 'agency' ? AuditModuleEnum.AGENCIES : AuditModuleEnum.RESIDENTIAL_COMPLEXES,
      actorType: ActorType.CUSTOMER,
      actorId: userId,
      action: AuditAction.UNPUBLISHED,
      entityType: entityType,
      entityId: entityId,
      entityName: entityName,
      changes: {
        before: { entityStatus: EntityStatus.ACTIVE },
        after: { entityStatus: EntityStatus.INACTIVE },
        fields: ['entityStatus'],
      },
    });

    this.logger.log(`Entity ${entityType}/${entityId} unpublished by user ${userId}`);
  }

  /**
   * Cron job - expire business trials with 3-day grace period before unpublishing.
   * Phase 1: When trial ends → deactivate trial, set grace period (3 days). New listings blocked but page stays visible.
   * Phase 2: After grace period → unpublish brand page if no active package.
   */
  @Cron('0 * * * *') // hourly
  async expireBusinessTrials(): Promise<void> {
    const now = new Date();
    const graceDays = 3;

    // --- Phase 1: Expire trials and start grace period ---
    const agenciesExpiring = await this.agencyRepository.find({
      where: {
        trialIsActive: true,
        trialEndAt: LessThan(now),
        entityStatus: EntityStatus.ACTIVE,
      },
    });

    for (const agency of agenciesExpiring) {
      const gracePeriodEnd = new Date(now);
      gracePeriodEnd.setDate(gracePeriodEnd.getDate() + graceDays);

      await this.agencyRepository.update(agency.id, {
        trialIsActive: false,
        trialGracePeriodEndAt: gracePeriodEnd,
      });
      this.logger.log(
        `Agency ${agency.id} trial expired, grace period until ${gracePeriodEnd.toISOString()}`,
      );

      // Send trial expired email
      try {
        if (agency.ownerId) {
          const customer = await this.customerRepository.findOne({ where: { id: agency.ownerId } });
          if (customer?.profileData?.email) {
            await this.notificationService.sendTrialExpiredNotification(
              customer.profileData.email,
              agency.name || 'Agentlik',
              'agency',
              gracePeriodEnd,
            );
          }
        }
      } catch (error: unknown) {
        this.logger.warn(
          `Failed to send trial expired email for agency ${agency.id}: ${getErrorMessage(error)}`,
        );
      }
    }

    const complexesExpiring = await this.residentialComplexRepository.find({
      where: {
        trialIsActive: true,
        trialEndAt: LessThan(now),
        entityStatus: EntityStatus.ACTIVE,
      },
    });

    for (const complex of complexesExpiring) {
      const gracePeriodEnd = new Date(now);
      gracePeriodEnd.setDate(gracePeriodEnd.getDate() + graceDays);

      await this.residentialComplexRepository.update(complex.id, {
        trialIsActive: false,
        trialGracePeriodEndAt: gracePeriodEnd,
      });
      this.logger.log(
        `ResidentialComplex ${complex.id} trial expired, grace period until ${gracePeriodEnd.toISOString()}`,
      );

      // Send trial expired email
      try {
        if (complex.ownerId) {
          const customer = await this.customerRepository.findOne({
            where: { id: complex.ownerId },
          });
          if (customer?.profileData?.email) {
            await this.notificationService.sendTrialExpiredNotification(
              customer.profileData.email,
              complex.name || 'Yaşayış Kompleksi',
              'residential_complex',
              gracePeriodEnd,
            );
          }
        }
      } catch (error: unknown) {
        this.logger.warn(
          `Failed to send trial expired email for complex ${complex.id}: ${getErrorMessage(error)}`,
        );
      }
    }

    // --- Phase 2: Unpublish after grace period ends ---
    const agenciesGraceEnded = await this.agencyRepository.find({
      where: {
        trialIsActive: false,
        trialGracePeriodEndAt: LessThan(now),
        entityStatus: EntityStatus.ACTIVE,
      },
    });

    for (const agency of agenciesGraceEnded) {
      let hasActivePackage = false;
      if (agency.ownerId) {
        const pkg = await this.userPackageService.getActivePackage(
          agency.ownerId,
          PackageType.AGENCY,
          agency.id,
        );
        hasActivePackage = !!pkg;
      }

      if (!hasActivePackage) {
        await this.agencyRepository.update(agency.id, {
          entityStatus: EntityStatus.INACTIVE,
          isActive: false,
          trialGracePeriodEndAt: undefined,
        });
        this.logger.log(`Agency ${agency.id} unpublished after trial grace period ended`);
      } else {
        // Has package now, clear grace period
        await this.agencyRepository.update(agency.id, {
          trialGracePeriodEndAt: undefined,
        });
      }
    }

    const complexesGraceEnded = await this.residentialComplexRepository.find({
      where: {
        trialIsActive: false,
        trialGracePeriodEndAt: LessThan(now),
        entityStatus: EntityStatus.ACTIVE,
      },
    });

    for (const complex of complexesGraceEnded) {
      let hasActivePackage = false;
      if (complex.ownerId) {
        const pkg = await this.userPackageService.getActivePackage(
          complex.ownerId,
          PackageType.RESIDENTIAL_COMPLEX,
          complex.id,
        );
        hasActivePackage = !!pkg;
      }

      if (!hasActivePackage) {
        await this.residentialComplexRepository.update(complex.id, {
          entityStatus: EntityStatus.INACTIVE,
          trialGracePeriodEndAt: undefined,
        });
        this.logger.log(
          `ResidentialComplex ${complex.id} unpublished after trial grace period ended`,
        );
      } else {
        await this.residentialComplexRepository.update(complex.id, {
          trialGracePeriodEndAt: undefined,
        });
      }
    }
  }

  /**
   * Cron job - send trial expiry notifications 3 days and 1 day before expiry
   */
  @Cron('0 9 * * *') // Every day at 9 AM
  async sendTrialExpiryNotifications(): Promise<void> {
    const now = new Date();
    const notificationDays = [3, 1];

    for (const daysRemaining of notificationDays) {
      const targetDate = new Date(now);
      targetDate.setDate(targetDate.getDate() + daysRemaining);
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      // Agencies expiring on target date
      const agencies = await this.agencyRepository.find({
        where: {
          trialIsActive: true,
          trialEndAt: Between(startOfDay, endOfDay),
          entityStatus: EntityStatus.ACTIVE,
        },
      });

      for (const agency of agencies) {
        try {
          if (!agency.ownerId) continue;
          const customer = await this.customerRepository.findOne({ where: { id: agency.ownerId } });
          const email = customer?.profileData?.email;
          if (!email) continue;

          await this.notificationService.sendTrialExpiringNotification(
            email,
            agency.name || 'Agentlik',
            'agency',
            daysRemaining,
            agency.trialEndAt!,
            agency.trialListingUsed ?? 0,
            agency.trialListingQuota ?? 0,
          );
          this.logger.log(
            `Sent trial expiry notification for agency ${agency.id} (${daysRemaining} days remaining)`,
          );
        } catch (error: unknown) {
          this.logger.error(
            `Error sending trial expiry notification for agency ${agency.id}: ${getErrorMessage(error)}`,
          );
        }
      }

      // Residential complexes expiring on target date
      const complexes = await this.residentialComplexRepository.find({
        where: {
          trialIsActive: true,
          trialEndAt: Between(startOfDay, endOfDay),
          entityStatus: EntityStatus.ACTIVE,
        },
      });

      for (const complex of complexes) {
        try {
          if (!complex.ownerId) continue;
          const customer = await this.customerRepository.findOne({
            where: { id: complex.ownerId },
          });
          const email = customer?.profileData?.email;
          if (!email) continue;

          await this.notificationService.sendTrialExpiringNotification(
            email,
            complex.name || 'Yaşayış Kompleksi',
            'residential_complex',
            daysRemaining,
            complex.trialEndAt!,
            complex.trialListingUsed ?? 0,
            complex.trialListingQuota ?? 0,
          );
          this.logger.log(
            `Sent trial expiry notification for complex ${complex.id} (${daysRemaining} days remaining)`,
          );
        } catch (error: unknown) {
          this.logger.error(
            `Error sending trial expiry notification for complex ${complex.id}: ${getErrorMessage(error)}`,
          );
        }
      }
    }
  }

  /**
   * Get applications that can be linked to entities (pending or approved without entityId)
   */
  async getUnlinkedApplications(): Promise<BusinessApplication[]> {
    return this.businessApplicationRepository.find({
      where: [
        { status: BusinessApplicationStatus.PENDING, entityId: IsNull() },
        { status: BusinessApplicationStatus.APPROVED, entityId: IsNull() },
      ],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get entity status history for current user (publish/unpublish for agency and/or complex).
   * Merges both if user has both, so "Dərc et" / "Deaktiv et" appear in Paketlər və yerləşdirmələr archive.
   */
  async getMyEntityStatusHistory(
    userId: string,
    limit = 50,
  ): Promise<{
    events: Array<{
      id: string;
      action: string;
      actorType: string;
      actorName: string;
      createdAt: Date;
      changes?: Record<string, unknown>;
    }>;
    total: number;
  }> {
    const agency = await this.getMyAgency(userId);
    const complex = await this.getMyComplex(userId);

    if (!agency && !complex) {
      return { events: [], total: 0 };
    }

    const allEvents: Array<{
      id: string;
      action: string;
      actorType: string;
      actorName: string;
      createdAt: Date;
      changes?: Record<string, unknown>;
    }> = [];

    if (agency) {
      const { events } = await this.getEntityStatusHistory('agency', agency.id, limit);
      allEvents.push(...events);
    }
    if (complex) {
      const { events } = await this.getEntityStatusHistory(
        'residential_complex',
        complex.id,
        limit,
      );
      allEvents.push(...events);
    }

    allEvents.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const trimmed = allEvents.slice(0, limit);

    return {
      events: trimmed,
      total: trimmed.length,
    };
  }

  /**
   * Get entity status history for one entity (publish/unpublish events)
   */
  async getEntityStatusHistory(
    entityType: 'agency' | 'residential_complex',
    entityId: string,
    limit = 20,
  ): Promise<{
    events: Array<{
      id: string;
      action: string;
      actorType: string;
      actorName: string;
      createdAt: Date;
      changes?: Record<string, unknown>;
    }>;
    total: number;
  }> {
    const { logs } = await this.auditLogService.getLogs({
      entityType: entityType,
      entityId: entityId,
      limit,
    });

    const statusEvents = logs.filter(
      (log) => log.action === AuditAction.PUBLISHED || log.action === AuditAction.UNPUBLISHED,
    );

    return {
      events: statusEvents.map((log) => ({
        id: log.id,
        action: String(log.action).toLowerCase(),
        actorType: log.actorType,
        actorName: log.actorName || log.actorId || '',
        createdAt: log.createdAt,
        changes: log.changes,
      })),
      total: statusEvents.length,
    };
  }
}
