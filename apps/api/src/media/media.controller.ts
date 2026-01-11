import { Controller, Post, Delete, Body, Param, UseGuards, Get, Res, Query, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { MediaService } from './media.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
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
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get(':mediaId')
  @Public()
  @ApiOperation({ summary: 'Get media file (proxy from S3)' })
  async getMedia(
    @Param('mediaId') mediaId: string,
    @Res() res: Response,
  ): Promise<void> {
    console.log(`[MediaController] GET /media/${mediaId}`);
    try {
      const { stream, contentType, contentLength } = await this.mediaService.getMediaStream(mediaId);
      console.log(`[MediaController] ✅ Success, sending ${contentLength} bytes, type: ${contentType}`);
      
      res.set({
        'Content-Type': contentType,
        'Content-Length': contentLength?.toString() || '',
        'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      });
      
      res.send(stream);
    } catch (error: any) {
      console.error(`[MediaController] ❌ Error for mediaId ${mediaId}:`, error?.message || error);
      if (error instanceof NotFoundException) {
        res.status(404).json({ message: 'Media not found', mediaId, error: error.message });
      } else {
        res.status(500).json({
          message: 'Error serving media file',
          mediaId,
          error: error?.message || 'Unknown error',
        });
      }
    }
  }

  @Get(':mediaId/presigned')
  @Public()
  @ApiOperation({ summary: 'Get presigned URL for media file' })
  async getPresignedUrl(
    @Param('mediaId') mediaId: string,
    @Query('expires') expires?: string,
  ): Promise<{ url: string; expiresIn: number }> {
    const expiresIn = expires ? parseInt(expires, 10) : 3600; // Default 1 hour
    const url = await this.mediaService.generatePresignedUrl(mediaId, expiresIn);
    return { url, expiresIn };
  }

  @Post('upload-url')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate presigned URL for media upload' })
  async generateUploadUrl(
    @Body() dto: GenerateUploadUrlDto,
  ): Promise<MediaUploadResponse> {
    return this.mediaService.generateUploadUrl(dto.listingId, dto.type, dto.mimeType);
  }

  @Post('complete')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Complete media upload and trigger processing' })
  async completeUpload(
    @Body() dto: CompleteMediaUploadDtoClass,
  ): Promise<{ message: string; mediaId: string }> {
    console.log(`[MediaController] POST /media/complete called with mediaId: ${dto.mediaId}, listingId: ${dto.listingId}`);
    try {
      await this.mediaService.completeUpload(dto);
      console.log(`[MediaController] completeUpload succeeded for mediaId: ${dto.mediaId}`);
      return { message: 'Upload completed, processing started', mediaId: dto.mediaId };
    } catch (error: any) {
      console.error(`[MediaController] completeUpload failed for mediaId: ${dto.mediaId}:`, error?.message || error);
      throw error;
    }
  }

  @Delete(':mediaId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete media' })
  async delete(
    @Param('mediaId') mediaId: string,
    @Body('listingId') listingId: string,
  ): Promise<void> {
    return this.mediaService.delete(mediaId, listingId);
  }
}

