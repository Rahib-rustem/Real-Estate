import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '@apartments/database';
import { ProfileData } from '@apartments/shared';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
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
    Object.assign(customer, data);
    return this.customersRepository.save(customer);
  }

  async updateProfile(id: string, profileData: ProfileData): Promise<Customer> {
    const customer = await this.findOne(id);
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
    customer.profileData = { ...customer.profileData, ...profileData };
    return this.customersRepository.save(customer);
  }
}

