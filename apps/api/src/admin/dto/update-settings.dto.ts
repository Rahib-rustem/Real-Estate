import { ApiProperty } from '@nestjs/swagger';
import { IsObject, IsOptional } from 'class-validator';

export class UpdateSettingsDto {
  @ApiProperty()
  @IsObject()
  general: Record<string, unknown>;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  business?: Record<string, unknown>;

  @ApiProperty()
  @IsObject()
  branding: Record<string, unknown>;

  @ApiProperty()
  @IsObject()
  notifications: Record<string, unknown>;

  @ApiProperty()
  @IsObject()
  security: Record<string, unknown>;
}
