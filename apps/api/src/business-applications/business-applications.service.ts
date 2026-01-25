import { Injectable, NotFoundException, BadRequestException, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsEmail, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  BusinessApplication,
  BusinessApplicationStatus,
  BusinessServiceType,
  Customer,
  Agency,
  AgencyMember,
  ResidentialComplex,
} from '@apartments/database';
import { NotificationService } from '../notifications/notification.service';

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

    return this.businessApplicationRepository.save(application);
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

          // Auto-create Agency entity (inactive until user publishes page)
          const agency = this.agencyRepository.create({
            name: application.companyName,
            isActive: false,
          });
          const savedAgency = await this.agencyRepository.save(agency);

          // Add applicant as agency owner (member)
          const member = this.agencyMemberRepository.create({
            agencyId: savedAgency.id,
            customerId: application.userId,
            isActive: true,
          });
          await this.agencyMemberRepository.save(member);

          this.logger.log(`Created Agency "${savedAgency.name}" (${savedAgency.id}) for user ${application.userId}`);
        } else if (application.serviceType === BusinessServiceType.RESIDENTIAL_COMPLEX) {
          customer.userType = 'agent';
          await this.customerRepository.save(customer);

          // Auto-create ResidentialComplex entity
          const complex = this.residentialComplexRepository.create({
            name: application.companyName,
            ownerId: application.userId,
            status: 'inactive',
          });
          const savedComplex = await this.residentialComplexRepository.save(complex);

          this.logger.log(`Created ResidentialComplex "${savedComplex.name}" (${savedComplex.id}) for user ${application.userId}`);
        }
      }
    }

    const savedApplication = await this.businessApplicationRepository.save(application);

    // Send notification to applicant
    const entityType = application.serviceType === BusinessServiceType.AGENCY ? 'agency' : 'residential_complex';
    await this.notificationService.sendBusinessApplicationApprovedNotification(savedApplication, entityType);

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

    // Send notification to applicant
    await this.notificationService.sendBusinessApplicationRejectedNotification(savedApplication, rejectReason);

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
}
