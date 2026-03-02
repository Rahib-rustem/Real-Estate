import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { EntityMediaService } from './entity-media.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { Public } from '../auth/decorators/public.decorator';
import { ImportFromUrlDto } from './dto/import-from-url.dto';

import { getErrorMessage } from '../common/types/errors.types';
@ApiTags('media')
@Controller('media/entity')
export class EntityMediaController {
  constructor(private readonly entityMediaService: EntityMediaService) {}

  @Get(':filename')
  @Public()
  @ApiOperation({ summary: 'Get entity logo/image (agency, residential complex)' })
  async getEntityImage(@Param('filename') filename: string, @Res() res: Response): Promise<void> {
    if (!filename || !/^[a-f0-9-]+\.(jpg|jpeg|png|webp|gif)$/i.test(filename)) {
      res.status(400).json({ message: 'Invalid filename' });
      return;
    }
    try {
      const { stream, contentType, contentLength } =
        await this.entityMediaService.getEntityLogoStream(filename);
      res.set({
        'Content-Type': contentType,
        'Content-Length': contentLength?.toString() || '',
        'Cache-Control': 'public, max-age=31536000',
      });
      res.send(stream);
    } catch (error: unknown) {
      res.status(404).json({ message: 'Entity image not found' });
    }
  }

  @Post('import-from-url')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Import image from URL and store on platform (admin)' })
  async importFromUrl(@Body() dto: ImportFromUrlDto) {
    return this.entityMediaService.importFromUrl(dto.url);
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Upload entity logo/image (admin)' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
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
  async upload(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException({
        message: 'File is required',
        messageAz: 'Fayl tələb olunur',
      });
    }
    return this.entityMediaService.uploadEntityImage(file.buffer, file.mimetype, file.originalname);
  }
}
