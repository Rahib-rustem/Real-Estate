import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from '@apartments/database';


import { getErrorMessage } from '../../common/types/errors.types';
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    @InjectRepository(Admin)
    private adminsRepository: Repository<Admin>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    try {
      // Check if user has admin role (now uses adminUserId)
      // user.id should be the AdminUser id for admin users
      const admin = await this.adminsRepository.findOne({
        where: { adminUserId: user.id },
      });

      if (!admin) {
        throw new ForbiddenException('Admin access required');
      }

      return true;
    } catch (error: unknown) {
      console.error('AdminGuard error:', error);
      if (error instanceof ForbiddenException) {
        throw error;
      }
      throw new ForbiddenException('Error checking admin access');
    }
  }
}
