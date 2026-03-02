/**
 * Main Admin Controller DTOs - public-users, admin-users, permissions, roles.
 */
import { ProfileData } from '@apartments/shared';
import { IsString, IsOptional, IsBoolean, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Profile data for user updates */
export class ProfileDataDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatarUrl?: string;
}

/** PUT /admin/public-users/:userId */
export class UpdatePublicUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfileDataDto)
  profileData?: ProfileData;

  @ApiPropertyOptional({ enum: ['owner', 'agent'] })
  @IsOptional()
  @IsString()
  userType?: 'owner' | 'agent';

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isVerified?: boolean;

  @ApiPropertyOptional({ description: 'Trust user for auto-moderation (bina.az style)' })
  @IsOptional()
  @IsBoolean()
  isTrustedForAutoModeration?: boolean;
}

/** POST /admin/admin-users/with-role */
export class CreateAdminUserWithRoleDto {
  @ApiProperty()
  @IsString()
  mobileNumber!: string;

  @ApiProperty()
  @IsString()
  password!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfileDataDto)
  profileData?: ProfileData;

  @ApiProperty()
  @IsString()
  roleId!: string;
}

/** POST /admin/admin-users */
export class CreateAdminUserDto {
  @ApiProperty()
  @IsString()
  mobileNumber!: string;

  @ApiProperty()
  @IsString()
  password!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfileDataDto)
  profileData?: ProfileData;
}

/** PUT /admin/admin-users/:adminUserId */
export class UpdateAdminUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfileDataDto)
  profileData?: ProfileData;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  password?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/** POST /admin/permissions */
export class CreatePermissionDto {
  @ApiProperty()
  @IsString()
  key!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

/** POST /admin/permissions/batch */
export class CreatePermissionsBatchDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  keys!: string[];
}

/** POST /admin/listings/bulk-delete, POST /admin/public-users/bulk-delete */
export class BulkDeleteIdsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  ids!: string[];
}

/** POST /admin/roles */
export class CreateRoleDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  permissionIds!: string[];
}
