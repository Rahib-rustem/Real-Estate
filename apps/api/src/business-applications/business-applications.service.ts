import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsEmail, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  BusinessApplication,
  BusinessApplicationStatus,
  BusinessServiceType,
  Customer,
} from '@apartments/database';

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

    // Update user type if user exists
    if (application.userId) {
      const customer = await this.customerRepository.findOne({
        where: { id: application.userId },
      });
      if (customer) {
        if (application.serviceType === BusinessServiceType.AGENCY) {
          customer.userType = 'agent';
        }
        await this.customerRepository.save(customer);
      }
    }

    return this.businessApplicationRepository.save(application);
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

    return this.businessApplicationRepository.save(application);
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

    return this.businessApplicationRepository.save(application);
  }

  async getPendingCount(): Promise<number> {
    return this.businessApplicationRepository.count({
      where: { status: BusinessApplicationStatus.PENDING },
    });
  }
}
