import { ApiProperty } from '@nestjs/swagger';
import { IsObject, IsOptional } from 'class-validator';

export class UpdateSettingsDto {
  @ApiProperty()
  @IsObject()
  general: Record<string, any>;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  business?: Record<string, any>;

  @ApiProperty()
  @IsObject()
  branding: Record<string, any>;

  @ApiProperty()
  @IsObject()
  notifications: Record<string, any>;

  @ApiProperty()
  @IsObject()
  security: Record<string, any>;
}
