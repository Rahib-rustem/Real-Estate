import {
  Controller,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Get,
  Res,
  Query,
  NotFoundException,
  BadRequestException,
  Sse,
  MessageEvent,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import {
  Observable,
  interval,
  map,
  takeWhile,
  startWith,
  switchMap,
  from,
  catchError,
  of,
} from 'rxjs';
import { getErrorMessage } from '../common/types/errors.types';
import { MediaService } from './media.service';
import { VideoStatusService, VideoProcessingStatus } from './video-status.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Customer, AdminUser, MusicCategory } from '@apartments/database';
import { MediaType, MediaUploadResponse, CompleteMediaUploadDto } from '@apartments/shared';
import { GenerateUploadUrlDto } from './dto/generate-upload-url.dto';
import { CompleteMediaUploadDtoClass } from './dto/complete-upload.dto';
import { BackgroundMusicService } from './background-music.service';

@ApiTags('media')
@Controller('media')
export class MediaController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly videoStatusService: VideoStatusService,
    private readonly bgmService: BackgroundMusicService,
  ) {}

  @Get('background-music/categories')
  @Public()
  @ApiOperation({ summary: 'Get background music categories with counts' })
  async getBackgroundMusicCategories() {
    const categories = await this.bgmService.getCategories();
    return { categories };
  }

  @Get('background-music/options')
  @Public()
  @ApiOperation({ summary: 'Get random background music options for video editor' })
  async getBackgroundMusicOptions(
    @Query('count') count?: string,
    @Query('category') category?: MusicCategory,
  ) {
    const n = count ? Math.min(parseInt(count, 10) || 6, 12) : 6;
    const tracks = await this.bgmService.getRandomActiveTracks(n, category);
    return { tracks };
  }

  @Get(':mediaId')
  @Public()
  @ApiOperation({ summary: 'Get media file (proxy from S3)' })
  async getMedia(@Param('mediaId') mediaId: string, @Res() res: Response): Promise<void> {
    console.log(`[MediaController] GET /media/${mediaId}`);
    try {
      const { stream, contentType, contentLength } =
        await this.mediaService.getMediaStream(mediaId);
      console.log(
        `[MediaController] ✅ Success, sending ${contentLength} bytes, type: ${contentType}`,
      );

      res.set({
        'Content-Type': contentType,
        'Content-Length': contentLength?.toString() || '',
        'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      });

      res.send(stream);
    } catch (error: unknown) {
      console.error(`[MediaController] ❌ Error for mediaId ${mediaId}:`, getErrorMessage(error));
      if (error instanceof NotFoundException) {
        res.status(404).json({ message: 'Media not found', mediaId, error: getErrorMessage(error) });
      } else {
        res.status(500).json({
          message: 'Error serving media file',
          mediaId,
          error: getErrorMessage(error),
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
  async generateUploadUrl(@Body() dto: GenerateUploadUrlDto): Promise<MediaUploadResponse> {
    return this.mediaService.generateUploadUrl(dto.listingId, dto.type, dto.mimeType);
  }

  /**
   * Proxy upload - browser sends file to API, API uploads to S3.
   * Avoids CORS issues with direct MinIO uploads.
   */
  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB for images
      fileFilter: (_, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (file && allowed.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Invalid file type. Allowed: JPEG, PNG, WebP, GIF'), false);
        }
      },
    }),
  )
  @ApiOperation({ summary: 'Upload image via API (proxy, no CORS)' })
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Body('listingId') listingId: string,
    @Body('isPrimary') isPrimary?: string,
  ): Promise<{ mediaId: string }> {
    if (!file) {
      throw new BadRequestException({
        message: 'File is required',
        messageAz: 'Fayl tələb olunur',
      });
    }
    if (!listingId) {
      throw new BadRequestException({
        message: 'listingId is required',
        messageAz: 'listingId tələb olunur',
      });
    }
    const media = await this.mediaService.uploadImageDirect(
      listingId,
      file.buffer,
      file.mimetype,
      isPrimary === 'true' || isPrimary === '1',
    );
    return { mediaId: media.id };
  }

  @Post('complete')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Complete media upload and trigger processing' })
  async completeUpload(
    @Body() dto: CompleteMediaUploadDtoClass,
  ): Promise<{ message: string; mediaId: string }> {
    console.log(
      `[MediaController] POST /media/complete called with mediaId: ${dto.mediaId}, listingId: ${dto.listingId}`,
    );
    try {
      await this.mediaService.completeUpload(dto);
      console.log(`[MediaController] completeUpload succeeded for mediaId: ${dto.mediaId}`);
      return { message: 'Upload completed, processing started', mediaId: dto.mediaId };
    } catch (error: unknown) {
      console.error(
        `[MediaController] completeUpload failed for mediaId: ${dto.mediaId}:`,
        getErrorMessage(error),
      );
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

  /**
   * Get video processing status
   */
  @Get('video/:mediaId/status')
  @Public()
  @ApiOperation({ summary: 'Get video processing status' })
  async getVideoStatus(@Param('mediaId') mediaId: string) {
    const status = await this.videoStatusService.getStatus(mediaId);
    if (!status) {
      throw new NotFoundException(`Status not found for video ${mediaId}`);
    }
    return status;
  }

  /**
   * Get all video statuses for a listing
   */
  @Get('listing/:listingId/video-statuses')
  @Public()
  @ApiOperation({ summary: 'Get all video processing statuses for a listing' })
  async getListingVideoStatuses(@Param('listingId') listingId: string) {
    return this.videoStatusService.getListingVideoStatuses(listingId);
  }

  /**
   * Server-Sent Events endpoint for real-time video processing status updates
   */
  @Sse('video/:mediaId/status/stream')
  @Public()
  @ApiOperation({ summary: 'Subscribe to video processing status updates (SSE)' })
  videoStatusStream(@Param('mediaId') mediaId: string): Observable<MessageEvent> {
    // Poll every 2 seconds for status updates
    return interval(2000).pipe(
      startWith(0),
      switchMap(() => from(this.videoStatusService.getStatus(mediaId))),
      map((status) => {
        if (!status) {
          return { data: { error: 'Status not found', mediaId } } as MessageEvent;
        }
        return { data: status } as MessageEvent;
      }),
      // Stop streaming when completed or failed
      takeWhile((event) => {
        const data = event.data as Record<string, unknown>;
        return (
          !data.error &&
          data.status !== VideoProcessingStatus.COMPLETED &&
          data.status !== VideoProcessingStatus.FAILED
        );
      }, true), // inclusive: emit the final completed/failed status
      catchError((error) => {
        console.error(`SSE error for mediaId ${mediaId}:`, error);
        return of({ data: { error: getErrorMessage(error), mediaId } } as MessageEvent);
      }),
    );
  }
}
