import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminUser } from '@apartments/database';
import { ProfileData } from '@apartments/shared';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(AdminUser)
    private adminUsersRepository: Repository<AdminUser>,
  ) {}

  async create(data: {
    mobileNumber: string;
    passwordHash: string;
    profileData?: ProfileData;
    isActive?: boolean;
  }): Promise<AdminUser> {
    const adminUser = this.adminUsersRepository.create(data);
    return this.adminUsersRepository.save(adminUser);
  }

  async findOne(id: string): Promise<AdminUser | null> {
    return this.adminUsersRepository.findOne({ where: { id } });
  }

  async findByMobileNumber(mobileNumber: string): Promise<AdminUser | null> {
    return this.adminUsersRepository.findOne({ where: { mobileNumber } });
  }

  async update(id: string, data: Partial<AdminUser>): Promise<AdminUser> {
    const adminUser = await this.findOne(id);
    if (!adminUser) {
      throw new NotFoundException('Admin user not found');
    }
    Object.assign(adminUser, data);
    return this.adminUsersRepository.save(adminUser);
  }
}

