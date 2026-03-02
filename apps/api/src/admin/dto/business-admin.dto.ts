/**
 * Business Applications Admin DTOs.
 */
import { EntityStatus } from '@apartments/database';
import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** PATCH :id/approve */
export class ApproveBusinessApplicationDto {
  @ApiPropertyOptional({ description: 'Admin notes (optional)' })
  @IsOptional()
  @IsString()
  adminNotes?: string;
}

/** POST :id/link-entity */
export class LinkEntityDto {
  @ApiProperty({ description: 'Existing entity ID (agency or residential complex)' })
  @IsString()
  entityId!: string;
}

/** PATCH entity/:entityType/:entityId/status */
export class UpdateEntityStatusDto {
  @ApiProperty({ enum: EntityStatus })
  @IsEnum(EntityStatus)
  status!: EntityStatus;
}
