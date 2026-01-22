import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '@apartments/database';
import { ProfileData } from '@apartments/shared';
import { SanitizeService } from '../common/sanitization/sanitize.service';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    private readonly sanitizeService: SanitizeService,
  ) {}

  async create(data: {
    mobileNumber: string;
    passwordHash?: string;
    isVerified?: boolean;
    profileData?: ProfileData;
    userType?: 'owner' | 'agent';
  }): Promise<Customer> {
    const customer = this.customersRepository.create(data);
    return this.customersRepository.save(customer);
  }

  async findOne(id: string): Promise<Customer | null> {
    return this.customersRepository.findOne({ where: { id } });
  }

  async findByMobileNumber(mobileNumber: string): Promise<Customer | null> {
    return this.customersRepository.findOne({ where: { mobileNumber } });
  }

  async update(id: string, data: Partial<Customer>): Promise<Customer> {
    const customer = await this.findOne(id);
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
    
    // Prevent mobile number updates - mobile number can never be changed
    if (data.mobileNumber !== undefined && data.mobileNumber !== customer.mobileNumber) {
      throw new BadRequestException('Mobile number cannot be updated');
    }
    
    // Remove mobileNumber from update data to ensure it's never changed
    const { mobileNumber, ...updateData } = data;
    
    Object.assign(customer, updateData);
    return this.customersRepository.save(customer);
  }

  async updateProfile(id: string, profileData: ProfileData): Promise<Customer> {
    // Sanitize profile data
    if (profileData.firstName) {
      profileData.firstName = this.sanitizeService.sanitizeName(profileData.firstName);
    }
    if (profileData.lastName) {
      profileData.lastName = this.sanitizeService.sanitizeName(profileData.lastName);
    }
    if (profileData.email) {
      profileData.email = this.sanitizeService.sanitizeText(profileData.email);
    }
    const customer = await this.findOne(id);
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
    
    // Ensure mobileNumber is never updated through profile update
    // Remove any mobileNumber field if it exists in profileData
    const { mobileNumber, ...safeProfileData } = profileData as any;
    if (mobileNumber !== undefined) {
      console.warn('Attempt to update mobileNumber through profile update was blocked');
    }
    
    customer.profileData = { ...customer.profileData, ...safeProfileData };
    return this.customersRepository.save(customer);
  }
}

