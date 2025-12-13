import { Injectable, CanActivate, ExecutionContext, ForbiddenException, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin, Role, Permission } from '@apartments/database';

export const PERMISSION_KEY = 'permission';
export const RequirePermission = (permission: string) => SetMetadata(PERMISSION_KEY, permission);

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    @InjectRepository(Admin)
    private adminsRepository: Repository<Admin>,
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
    @InjectRepository(Permission)
    private permissionsRepository: Repository<Permission>,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Get required permission from decorator
    const requiredPermission = this.reflector.getAllAndOverride<string>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no permission required, allow access (should use @RequirePermission decorator)
    if (!requiredPermission) {
      return true;
    }

    try {
      // Find admin entry for this user
      const admin = await this.adminsRepository.findOne({
        where: { adminUserId: user.id },
        relations: ['role', 'role.permissions'],
      });

      if (!admin) {
        throw new ForbiddenException('Admin access required');
      }

      // Check if user is super admin (has super_admin role)
      if (admin.role.name === 'super_admin') {
        return true; // Super admin has all permissions
      }

      // Check if role has the required permission
      if (!admin.role.permissions) {
        // Load permissions if not loaded
        const roleWithPermissions = await this.rolesRepository.findOne({
          where: { id: admin.roleId },
          relations: ['permissions'],
        });

        if (!roleWithPermissions || !roleWithPermissions.permissions) {
          throw new ForbiddenException('No permissions assigned to role');
        }

        admin.role.permissions = roleWithPermissions.permissions;
      }

      // Check if any permission matches
      const hasPermission = admin.role.permissions.some(
        (permission) => permission.key === requiredPermission,
      );

      if (!hasPermission) {
        throw new ForbiddenException(
          `Permission denied. Required permission: ${requiredPermission}`,
        );
      }

      return true;
    } catch (error: any) {
      console.error('PermissionGuard error:', error);
      if (error instanceof ForbiddenException) {
        throw error;
      }
      throw new ForbiddenException('Error checking permissions');
    }
  }
}

