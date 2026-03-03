import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Res,
  Request,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { BackgroundMusicAdminService } from '../services/background-music-admin.service';
import { MusicCategory } from '@apartments/database';
import {
  ImportBackgroundMusicInfoDto,
  ImportBackgroundMusicDto,
  UpdateBackgroundMusicTrackDto,
  ReorderBackgroundMusicDto,
} from '../dto/background-music.dto';

@Controller('admin/background-music')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class BackgroundMusicAdminController {
  constructor(private readonly bgmService: BackgroundMusicAdminService) {}

  @Get()
  @RequirePermission('cms.read')
  async list(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('category') category?: MusicCategory,
  ) {
    return this.bgmService.findAll({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      category,
    });
  }

  @Post('import/info')
  @RequirePermission('cms.read')
  async getImportInfo(@Body() body: ImportBackgroundMusicInfoDto) {
    if (!body.url) {
      throw new BadRequestException('URL tələb olunur');
    }
    return this.bgmService.getUrlInfo(body.url);
  }

  @Post('import')
  @RequirePermission('cms.write')
  async importFromUrl(@Request() req, @Body() body: ImportBackgroundMusicDto) {
    if (!body.url) {
      throw new BadRequestException('URL tələb olunur');
    }
    const name = body.name || 'Imported Track';
    const category = body.category ?? MusicCategory.DIGER;
    return this.bgmService.importFromUrl(body.url, name, category, req.user.id);
  }

  @Post('upload')
  @RequirePermission('cms.write')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
      fileFilter: (_, file, cb) => {
        if (file && (file.mimetype === 'audio/mpeg' || file.mimetype === 'audio/mp3')) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Yalnız MP3 faylları qəbul olunur'), false);
        }
      },
    }),
  )
  async upload(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
    @Body('name') name: string,
    @Body('category') category: MusicCategory,
  ) {
    if (!name) {
      throw new BadRequestException('Name is required');
    }
    return this.bgmService.upload(file, name, category || MusicCategory.OTHER, req.user.id);
  }

  @Get(':id/stream')
  @RequirePermission('cms.read')
  async stream(@Param('id') id: string, @Res() res: Response) {
    const track = await this.bgmService.findOne(id);
    try {
      const data = await this.bgmService.getAudioBuffer(track);
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': data.length.toString(),
        'Cache-Control': 'public, max-age=86400',
      });
      res.send(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      res.status(502).json({ message: 'Musiqi faylı əlçatan deyil', error: message });
    }
  }

  @Get(':id')
  @RequirePermission('cms.read')
  async getOne(@Param('id') id: string) {
    return this.bgmService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('cms.write')
  async update(
    @Request() req,
    @Param('id') id: string,
    @Body() body: UpdateBackgroundMusicTrackDto,
  ) {
    return this.bgmService.update(id, body, req.user.id);
  }

  @Patch(':id/toggle')
  @RequirePermission('cms.write')
  async toggle(@Request() req, @Param('id') id: string) {
    return this.bgmService.toggleActive(id, req.user.id);
  }

  @Patch('reorder/bulk')
  @RequirePermission('cms.write')
  async reorder(@Request() req, @Body() body: ReorderBackgroundMusicDto) {
    if (!Array.isArray(body?.ids) || body.ids.length === 0) {
      throw new BadRequestException('ids array is required and must not be empty');
    }
    await this.bgmService.reorder(body.ids, req.user.id);
    return { success: true };
  }

  @Delete(':id')
  @RequirePermission('cms.write')
  async remove(@Request() req, @Param('id') id: string) {
    await this.bgmService.remove(id, req.user.id);
    return { success: true };
  }
}
