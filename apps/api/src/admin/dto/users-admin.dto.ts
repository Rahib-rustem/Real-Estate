/**
 * Users Admin DTOs.
 */
import {
  ActivityType,
  SuspensionType,
  SuspensionReason,
  CommunicationType,
} from '@apartments/database';
import { IsString, IsOptional, IsEnum, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** POST /admin/users/:userId/activity-logs */
export class LogActivityDto {
  @ApiProperty({ enum: ActivityType })
  @IsEnum(ActivityType)
  activityType!: ActivityType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  userAgent?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

/** POST /admin/users/:userId/suspend */
export class SuspendUserDto {
  @ApiProperty({ enum: SuspensionType })
  @IsEnum(SuspensionType)
  suspensionType!: SuspensionType;

  @ApiProperty({ enum: SuspensionReason })
  @IsEnum(SuspensionReason)
  reason!: SuspensionReason;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reasonDetails?: string;

  @ApiPropertyOptional({ description: 'ISO date string' })
  @IsOptional()
  @IsString()
  startsAt?: string;

  @ApiPropertyOptional({ description: 'ISO date string' })
  @IsOptional()
  @IsString()
  endsAt?: string;
}

/** POST /admin/users/:userId/communications */
export class SendCommunicationDto {
  @ApiProperty({ enum: CommunicationType })
  @IsEnum(CommunicationType)
  type!: CommunicationType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiProperty()
  @IsString()
  message!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  templateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
