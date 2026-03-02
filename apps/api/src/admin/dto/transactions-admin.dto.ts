/**
 * Transactions Admin DTOs.
 */
import { RefundReason, DisputeReason, DisputeStatus } from '@apartments/database';
import { IsString, IsNumber, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** POST /admin/transactions/:id/refund */
export class ProcessRefundDto {
  @ApiProperty()
  @IsNumber()
  amount!: number;

  @ApiProperty({ enum: RefundReason })
  @IsEnum(RefundReason)
  reason!: RefundReason;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

/** POST /admin/transactions/disputes */
export class CreateDisputeDto {
  @ApiProperty()
  @IsString()
  transactionId!: string;

  @ApiProperty()
  @IsString()
  customerId!: string;

  @ApiProperty({ enum: DisputeReason })
  @IsEnum(DisputeReason)
  reason!: DisputeReason;

  @ApiProperty()
  @IsString()
  description!: string;
}

/** PATCH /admin/transactions/disputes/:id/resolve */
export class ResolveDisputeDto {
  @ApiProperty({
    enum: [DisputeStatus.RESOLVED, DisputeStatus.REJECTED],
    description: 'RESOLVED or REJECTED only',
  })
  @IsEnum(DisputeStatus)
  status!: DisputeStatus.RESOLVED | DisputeStatus.REJECTED;

  @ApiProperty()
  @IsString()
  resolutionNotes!: string;

  @ApiPropertyOptional()
  @IsOptional()
  issueRefund?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  refundAmount?: number;
}
