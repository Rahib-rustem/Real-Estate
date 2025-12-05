import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@apartments/database';
import { ProfileData } from '@apartments/shared';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(data: {
    mobileNumber: string;
    passwordHash?: string;
    isVerified?: boolean;
    profileData?: ProfileData;
  }): Promise<User> {
    const user = this.usersRepository.create(data);
    return this.usersRepository.save(user);
  }

  async findOne(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByMobileNumber(mobileNumber: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { mobileNumber } });
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    const user = await this.findOne(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    Object.assign(user, data);
    return this.usersRepository.save(user);
  }

  async updateProfile(id: string, profileData: ProfileData): Promise<User> {
    const user = await this.findOne(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.profileData = { ...user.profileData, ...profileData };
    return this.usersRepository.save(user);
  }
}

