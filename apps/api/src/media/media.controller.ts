import { Controller, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MediaService } from './media.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer, AdminUser } from '@apartments/database';
import {
  MediaType,
  MediaUploadResponse,
  CompleteMediaUploadDto,
} from '@apartments/shared';
import { GenerateUploadUrlDto } from './dto/generate-upload-url.dto';
import { CompleteMediaUploadDtoClass } from './dto/complete-upload.dto';

@ApiTags('media')
@Controller('media')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload-url')
  @ApiOperation({ summary: 'Generate presigned URL for media upload' })
  async generateUploadUrl(
    @Body() dto: GenerateUploadUrlDto,
  ): Promise<MediaUploadResponse> {
    return this.mediaService.generateUploadUrl(dto.listingId, dto.type, dto.mimeType);
  }

  @Post('complete')
  @ApiOperation({ summary: 'Complete media upload and trigger processing' })
  async completeUpload(
    @Body() dto: CompleteMediaUploadDtoClass,
  ): Promise<{ message: string; mediaId: string }> {
    await this.mediaService.completeUpload(dto);
    return { message: 'Upload completed, processing started', mediaId: dto.mediaId };
  }

  @Delete(':mediaId')
  @ApiOperation({ summary: 'Delete media' })
  async delete(
    @Param('mediaId') mediaId: string,
    @Body('listingId') listingId: string,
  ): Promise<void> {
    return this.mediaService.delete(mediaId, listingId);
  }
}

