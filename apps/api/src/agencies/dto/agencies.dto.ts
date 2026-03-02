/**
 * Agencies API DTOs.
 */
import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** POST users/me/agency-requests - request to join agency */
export class SendJoinRequestDto {
  @ApiProperty({ description: 'Agency ID to join' })
  @IsString()
  agencyId!: string;

  @ApiPropertyOptional({ description: 'Optional message to agency owner' })
  @IsOptional()
  @IsString()
  message?: string;
}

/** POST agencies/my/members/invite - invite user by phone */
export class InviteMemberDto {
  @ApiProperty({ description: 'User mobile number' })
  @IsString()
  mobileNumber!: string;

  @ApiPropertyOptional({ description: 'Optional invitation message' })
  @IsOptional()
  @IsString()
  message?: string;
}

/** POST admin/agencies/:id/join-requests - admin sends join request on behalf of customer */
export class AdminSendJoinRequestDto {
  @ApiProperty({ description: 'Customer ID to send request for' })
  @IsString()
  customerId!: string;

  @ApiPropertyOptional({ description: 'Optional message to agency' })
  @IsOptional()
  @IsString()
  message?: string;
}
