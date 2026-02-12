import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class ImportFromUrlDto {
  @ApiProperty({ example: 'https://example.com/logo.png' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^https?:\/\/.+/i, { message: 'URL must start with http:// or https://' })
  url: string;
}
