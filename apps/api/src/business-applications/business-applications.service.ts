import { Injectable, NotFoundException, BadRequestException, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsEmail, IsEnum, IsNotEmpty, IsString } from 'class-validator';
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
} from '@apartments/database';
import { NotificationService } from '../notifications/notification.service';
import { CustomerNotificationService } from '../notifications/customer-notification.service';

/** Statuses returned by my-applications; rejected are excluded. */
const VISIBLE_TO_USER_STATUSES: BusinessApplicationStatus[] = [
  BusinessApplicationStatus.APPROVED,
  BusinessApplicationStatus.PENDING,
];

export class RejectBusinessApplicationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'Rədd səbəbi mütləq daxil edilməlidir' })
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

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  companyName: string;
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
    private readonly notificationService: NotificationService,
    @Inject(forwardRef(() => CustomerNotificationService))
    private readonly customerNotificationService: CustomerNotificationService,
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
      userId,
      status: BusinessApplicationStatus.PENDING,
    });

    const saved = await this.businessApplicationRepository.save(application);

    // Send notification to user about submission
    if (userId) {
      await this.customerNotificationService.notifyBusinessRequestSubmitted(userId, dto.companyName);
    }

    return saved;
  }

  async findAll(status?: BusinessApplicationStatus): Promise<BusinessApplication[]> {
    const where: any = {};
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

      if (typeof message === 'string' && message.includes('relation') && message.includes('does not exist')) {
        const tableName = message.match(/relation "([^"]+)"/)?.[1] ?? 'unknown';
        this.logger.error(`Table '${tableName}' does not exist. Database may need migrations or API server restart.`);
        throw new BadRequestException(
          `Business applications table does not exist (missing: ${tableName}). Please run database migrations: npm run db:migrate. If migrations already ran, restart the API server.`
        );
      }

      throw err;
    }
  }

  async approve(id: string, adminNotes?: string): Promise<BusinessApplication> {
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

          this.logger.log(`Created Agency "${savedAgency.name}" (${savedAgency.id}) for user ${application.userId} and linked to application ${application.id}`);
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

          this.logger.log(`Created ResidentialComplex "${savedComplex.name}" (${savedComplex.id}) for user ${application.userId} and linked to application ${application.id}`);
        }
      }
    }

    const savedApplication = await this.businessApplicationRepository.save(application);

    // Send notifications to applicant
    const entityType = application.serviceType === BusinessServiceType.AGENCY ? 'agency' : 'residential_complex';
    await this.notificationService.sendBusinessApplicationApprovedNotification(savedApplication, entityType);

    // Send in-app notification
    if (application.userId) {
      await this.customerNotificationService.notifyBusinessRequestApproved(
        application.userId,
        application.companyName,
        entityType,
      );
    }

    return savedApplication;
  }

  async reject(id: string, rejectReason: string): Promise<BusinessApplication> {
    if (!rejectReason || !String(rejectReason).trim()) {
      throw new BadRequestException('Rədd səbəbi mütləq daxil edilməlidir');
    }

    const application = await this.findOne(id);

    if (application.status !== BusinessApplicationStatus.PENDING) {
      throw new BadRequestException('Bu müraciət artıq baxılıb');
    }

    application.status = BusinessApplicationStatus.REJECTED;
    application.adminNotes = String(rejectReason).trim();
    application.reviewedAt = new Date();

    const savedApplication = await this.businessApplicationRepository.save(application);

    // Send notifications to applicant
    await this.notificationService.sendBusinessApplicationRejectedNotification(savedApplication, rejectReason);

    // Send in-app notification
    if (application.userId) {
      await this.customerNotificationService.notifyBusinessRequestRejected(
        application.userId,
        application.companyName,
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

  async updateAgency(agencyId: string, dto: Partial<Agency>): Promise<Agency> {
    await this.agencyRepository.update(agencyId, dto);
    return this.agencyRepository.findOneBy({ id: agencyId });
  }

  async updateComplex(complexId: string, dto: Partial<ResidentialComplex>): Promise<ResidentialComplex> {
    // Don't allow changing ownerId or status via this method
    delete dto.ownerId;
    delete (dto as any).status;
    await this.residentialComplexRepository.update(complexId, dto);
    return this.residentialComplexRepository.findOneBy({ id: complexId });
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
   * Link a business application to an existing entity (Agency or ResidentialComplex)
   * This is the new flow where admin creates entity first, then links it to the application
   */
  async linkToEntity(applicationId: string, entityId: string): Promise<BusinessApplication> {
    const application = await this.findOne(applicationId);

    if (application.status !== BusinessApplicationStatus.PENDING && application.status !== BusinessApplicationStatus.APPROVED) {
      throw new BadRequestException('Yalnız gözləmədə və ya təsdiqlənmiş müraciət birləşdirilə bilər');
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
      const entityType = application.serviceType === BusinessServiceType.AGENCY ? 'agency' : 'residential_complex';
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
  ): Promise<void> {
    if (entityType === 'agency') {
      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!agency) {
        throw new NotFoundException('Agentlik tapılmadı');
      }
      agency.entityStatus = status;
      // Sync isActive with entityStatus for backward compatibility
      agency.isActive = status === EntityStatus.ACTIVE;
      await this.agencyRepository.save(agency);
    } else {
      const complex = await this.residentialComplexRepository.findOne({ where: { id: entityId } });
      if (!complex) {
        throw new NotFoundException('Yaşayış kompleksi tapılmadı');
      }
      complex.entityStatus = status;
      await this.residentialComplexRepository.save(complex);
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

      if (agency.entityStatus !== EntityStatus.PENDING_REVIEW && agency.entityStatus !== EntityStatus.INACTIVE) {
        throw new BadRequestException('Bu agentlik dərc edilə bilməz');
      }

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

      if (complex.entityStatus !== EntityStatus.PENDING_REVIEW && complex.entityStatus !== EntityStatus.INACTIVE) {
        throw new BadRequestException('Bu kompleks dərc edilə bilməz');
      }

      complex.entityStatus = EntityStatus.ACTIVE;
      complex.status = 'active'; // Also set the construction status
      await this.residentialComplexRepository.save(complex);
    }

    // Notify user
    if (userId) {
      await this.customerNotificationService.create({
        customerId: userId,
        type: 'entity_published' as any,
        category: 'business' as any,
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
    if (entityType === 'agency') {
      const member = await this.agencyMemberRepository.findOne({
        where: { agencyId: entityId, customerId: userId, isActive: true },
      });
      if (!member) {
        throw new BadRequestException('Bu agentliyə girişiniz yoxdur');
      }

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

      await this.residentialComplexRepository.update(entityId, {
        entityStatus: EntityStatus.INACTIVE,
      });
    }

    this.logger.log(`Entity ${entityType}/${entityId} unpublished by user ${userId}`);
  }

  /**
   * Get applications that can be linked to entities (pending or approved without entityId)
   */
  async getUnlinkedApplications(): Promise<BusinessApplication[]> {
    return this.businessApplicationRepository.find({
      where: [
        { status: BusinessApplicationStatus.PENDING, entityId: null as any },
        { status: BusinessApplicationStatus.APPROVED, entityId: null as any },
      ],
      order: { createdAt: 'DESC' },
    });
  }
}
