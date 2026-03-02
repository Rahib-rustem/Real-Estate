import {
  Controller,
  Post,
  Patch,
  Head,
  Delete,
  Options,
  Get,
  Body,
  Param,
  Req,
  Res,
  UseGuards,
  Headers,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { TusUploadService } from './tus-upload.service';
import { UploadRateLimiterService } from './upload-rate-limiter.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer } from '@apartments/database';
import { MediaType } from '@apartments/shared';
import { TusCreateUploadBodyDto } from './dto/tus-upload.dto';
import { getErrorMessage } from '../common/types/errors.types';

/**
 * TUS Upload Controller
 * Implements tus.io resumable upload protocol v1.0.0
 *
 * Endpoints:
 * - OPTIONS /tus - Get server capabilities
 * - POST /tus - Create new upload
 * - HEAD /tus/:id - Get upload offset/status
 * - PATCH /tus/:id - Upload chunk
 * - DELETE /tus/:id - Cancel upload
 */
@ApiTags('media')
@Controller('media/tus')
export class TusUploadController {
  constructor(
    private readonly tusService: TusUploadService,
    private readonly rateLimiter: UploadRateLimiterService,
  ) {}

  /**
   * Add TUS headers to response
   */
  private addTusHeaders(res: Response): void {
    const info = this.tusService.getServerInfo();
    res.setHeader('Tus-Resumable', info.version);
    res.setHeader('Tus-Version', info.version);
    res.setHeader('Tus-Extension', info.extensions);
    res.setHeader('Tus-Max-Size', info.maxSize.toString());
    res.setHeader(
      'Access-Control-Expose-Headers',
      'Upload-Offset, Upload-Length, Upload-Metadata, Tus-Resumable, Tus-Version, Tus-Extension, Tus-Max-Size, Location',
    );
  }

  /**
   * OPTIONS - Get server capabilities
   */
  @Options()
  @ApiOperation({ summary: 'TUS: Get server capabilities' })
  async options(@Res() res: Response): Promise<void> {
    this.addTusHeaders(res);
    res.setHeader('Access-Control-Allow-Methods', 'POST, HEAD, PATCH, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Upload-Length, Upload-Metadata, Upload-Offset, Tus-Resumable, X-Requested-With, Authorization',
    );
    res.status(HttpStatus.NO_CONTENT).send();
  }

  /**
   * POST - Create new upload
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'TUS: Create new resumable upload' })
  async createUpload(
    @Headers('upload-length') uploadLength: string,
    @Headers('upload-metadata') uploadMetadata: string,
    @Headers('tus-resumable') tusResumable: string,
    @Body() body: TusCreateUploadBodyDto,
    @CurrentUser() user: Customer,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    this.addTusHeaders(res);

    // Debug logging
    console.log('[TUS] Create upload request:', {
      tusResumable,
      uploadLength,
      uploadMetadata: uploadMetadata?.substring(0, 200),
      userId: user?.id,
      hasVideoEditsInBody: !!body?.videoEdits,
    });

    // Validate TUS version
    if (tusResumable !== '1.0.0') {
      console.log('[TUS] Error: Unsupported TUS version:', tusResumable);
      res.status(HttpStatus.PRECONDITION_FAILED).json({ error: 'Unsupported TUS version' });
      return;
    }

    // Parse metadata from header
    const metadata = this.parseMetadata(uploadMetadata);

    // videoEdits sent in body (not header) to avoid 431 header-too-large errors
    if (body?.videoEdits) {
      metadata.videoEdits = JSON.stringify(body.videoEdits);
    }

    console.log('[TUS] Parsed metadata:', {
      ...metadata,
      videoEdits: metadata.videoEdits ? '(present)' : '(none)',
    });

    const listingId = metadata.listingId;
    const mediaType = (metadata.mediaType as MediaType) || MediaType.VIDEO;
    const mimeType = metadata.mimeType || 'video/mp4';
    const filename = metadata.filename || 'video.mp4';
    const size = parseInt(uploadLength, 10);

    if (!listingId) {
      console.log('[TUS] Error: Missing listingId in metadata');
      res.status(HttpStatus.BAD_REQUEST).json({ error: 'Missing listingId in metadata' });
      return;
    }

    if (isNaN(size) || size <= 0) {
      console.log('[TUS] Error: Invalid Upload-Length:', uploadLength);
      res.status(HttpStatus.BAD_REQUEST).json({ error: 'Invalid Upload-Length' });
      return;
    }

    // Check rate limits
    const userId = user?.id || 'anonymous';
    const ipAddress = req.ip || req.socket?.remoteAddress || '0.0.0.0';
    const userTier = ('tier' in user ? user.tier : undefined) || 'free';

    const rateLimitResult = await this.rateLimiter.checkAllLimits(
      userId,
      ipAddress,
      size,
      userTier,
    );
    if (!rateLimitResult.allowed) {
      res.setHeader('Retry-After', rateLimitResult.retryAfter?.toString() || '3600');
      res.status(HttpStatus.TOO_MANY_REQUESTS).json({
        error: rateLimitResult.reason || 'Yükləmə limiti aşıldı',
        retryAfter: rateLimitResult.retryAfter,
        resetAt: rateLimitResult.resetAt,
      });
      return;
    }

    try {
      // Track concurrent upload
      await this.rateLimiter.startUpload(userId);

      const result = await this.tusService.createUpload(
        listingId,
        mediaType,
        mimeType,
        filename,
        size,
        metadata,
      );

      // Record the upload for rate limiting
      await this.rateLimiter.recordUpload(userId, ipAddress, size, userTier);

      res.setHeader('Location', result.uploadUrl);
      res.setHeader('Upload-Offset', '0');
      res.setHeader('X-Media-Id', result.mediaId);
      res.setHeader('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
      res.status(HttpStatus.CREATED).json({
        uploadId: result.uploadId,
        uploadUrl: result.uploadUrl,
        mediaId: result.mediaId,
      });
    } catch (error: unknown) {
      // End concurrent tracking on error
      await this.rateLimiter.endUpload(userId);
      res.status(HttpStatus.BAD_REQUEST).json({ error: getErrorMessage(error) });
    }
  }

  /**
   * GET - Get rate limit status
   */
  @Get('limits')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get upload rate limit status' })
  async getRateLimitStatus(@CurrentUser() user: Customer): Promise<Record<string, unknown>> {
    const userId = user?.id || 'anonymous';
    const userTier = ('tier' in user ? user.tier : undefined) || 'free';
    return this.rateLimiter.getUserLimitStatus(userId, userTier);
  }

  /**
   * HEAD - Get upload status/offset
   */
  @Head(':uploadId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'TUS: Get upload status' })
  async getUploadStatus(@Param('uploadId') uploadId: string, @Res() res: Response): Promise<void> {
    this.addTusHeaders(res);

    const info = await this.tusService.getUploadInfo(uploadId);

    if (!info) {
      res.status(HttpStatus.NOT_FOUND).send();
      return;
    }

    res.setHeader('Upload-Offset', info.offset.toString());
    res.setHeader('Upload-Length', info.size.toString());
    res.setHeader('Cache-Control', 'no-store');
    res.status(HttpStatus.OK).send();
  }

  /**
   * PATCH - Upload chunk
   */
  @Patch(':uploadId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'TUS: Upload chunk' })
  async uploadChunk(
    @Param('uploadId') uploadId: string,
    @Headers('upload-offset') uploadOffset: string,
    @Headers('content-type') contentType: string,
    @Headers('tus-resumable') tusResumable: string,
    @CurrentUser() user: Customer,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    this.addTusHeaders(res);

    // Validate TUS version
    if (tusResumable !== '1.0.0') {
      res.status(HttpStatus.PRECONDITION_FAILED).json({ error: 'Unsupported TUS version' });
      return;
    }

    // Validate content type
    if (contentType !== 'application/offset+octet-stream') {
      res.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).json({
        error: 'Content-Type must be application/offset+octet-stream',
      });
      return;
    }

    const offset = parseInt(uploadOffset, 10);
    if (isNaN(offset) || offset < 0) {
      res.status(HttpStatus.BAD_REQUEST).json({ error: 'Invalid Upload-Offset' });
      return;
    }

    try {
      // Read raw body
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      const body = Buffer.concat(chunks);

      const result = await this.tusService.uploadChunk(uploadId, offset, body);

      res.setHeader('Upload-Offset', result.newOffset.toString());

      if (result.complete) {
        // End concurrent upload tracking when upload completes
        const userId = user?.id || 'anonymous';
        await this.rateLimiter.endUpload(userId);
        res.status(HttpStatus.NO_CONTENT).json({ complete: true, offset: result.newOffset });
      } else {
        res.status(HttpStatus.NO_CONTENT).send();
      }
    } catch (error: unknown) {
      const msg = getErrorMessage(error);
      if (msg.includes('not found')) {
        res.status(HttpStatus.NOT_FOUND).json({ error: msg });
      } else if (msg.includes('Offset mismatch')) {
        res.status(HttpStatus.CONFLICT).json({ error: msg });
      } else {
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ error: msg });
      }
    }
  }

  /**
   * DELETE - Cancel upload
   */
  @Delete(':uploadId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'TUS: Cancel upload' })
  async cancelUpload(
    @Param('uploadId') uploadId: string,
    @CurrentUser() user: Customer,
    @Res() res: Response,
  ): Promise<void> {
    this.addTusHeaders(res);

    try {
      await this.tusService.cancelUpload(uploadId);
      // End concurrent upload tracking
      const userId = user?.id || 'anonymous';
      await this.rateLimiter.endUpload(userId);
      res.status(HttpStatus.NO_CONTENT).send();
    } catch (error: unknown) {
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ error: getErrorMessage(error) });
    }
  }

  /**
   * Parse TUS metadata header
   * Format: key base64value, key2 base64value2
   */
  private parseMetadata(metadataHeader: string): Record<string, string> {
    const result: Record<string, string> = {};

    if (!metadataHeader) return result;

    const pairs = metadataHeader.split(',');
    for (const pair of pairs) {
      const [key, value] = pair.trim().split(' ');
      if (key && value) {
        try {
          result[key] = Buffer.from(value, 'base64').toString('utf-8');
        } catch {
          result[key] = value;
        }
      } else if (key) {
        result[key] = '';
      }
    }

    return result;
  }
}
