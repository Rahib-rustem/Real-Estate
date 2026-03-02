/**
 * Listings Admin API DTOs.
 */
import { IsArray, ArrayMinSize, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/** POST /admin/listings/bulk-delete */
export class BulkDeleteListingsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1, { message: 'ids array must not be empty' })
  @IsString({ each: true })
  ids!: string[];
}
