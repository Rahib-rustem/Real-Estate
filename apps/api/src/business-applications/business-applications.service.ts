import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  BusinessApplication,
  BusinessApplicationStatus,
  BusinessServiceType,
  Customer,
} from '@apartments/database';

export class CreateBusinessApplicationDto {
  name: string;
  mobileNumber: string;
  email: string;
  serviceType: BusinessServiceType;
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

    return this.businessApplicationRepository.find({
      where,
      relations: ['user'],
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

  async findByUserId(userId: string): Promise<BusinessApplication[]> {
    try {
      return await this.businessApplicationRepository.find({
        where: { userId },
        order: { createdAt: 'DESC' },
      });
    } catch (err: any) {
      this.logger.error(`Error in findByUserId: ${err?.message}`, err?.stack);
      
      // Check if it's a table not found error
      if (err?.message?.includes('relation') && err?.message?.includes('does not exist')) {
        const tableName = err?.message?.match(/relation "([^"]+)"/)?.[1] || 'unknown';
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

  async reject(id: string, adminNotes?: string): Promise<BusinessApplication> {
    const application = await this.findOne(id);

    if (application.status !== BusinessApplicationStatus.PENDING) {
      throw new BadRequestException('Bu müraciət artıq baxılıb');
    }

    application.status = BusinessApplicationStatus.REJECTED;
    application.adminNotes = adminNotes || null;
    application.reviewedAt = new Date();

    return this.businessApplicationRepository.save(application);
  }

  async getPendingCount(): Promise<number> {
    return this.businessApplicationRepository.count({
      where: { status: BusinessApplicationStatus.PENDING },
    });
  }
}
