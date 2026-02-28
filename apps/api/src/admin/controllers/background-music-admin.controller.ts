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
  async getImportInfo(@Body() body: { url: string }) {
    if (!body.url) {
      throw new BadRequestException('URL tələb olunur');
    }
    return this.bgmService.getUrlInfo(body.url);
  }

  @Post('import')
  @RequirePermission('cms.write')
  async importFromUrl(
    @Body() body: { url: string; name?: string; category?: MusicCategory },
  ) {
    if (!body.url) {
      throw new BadRequestException('URL tələb olunur');
    }
    const name = body.name || 'Imported Track';
    const category = body.category || MusicCategory.DIGER;
    return this.bgmService.importFromUrl(body.url, name, category);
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
    @UploadedFile() file: Express.Multer.File,
    @Body('name') name: string,
    @Body('category') category: MusicCategory,
  ) {
    if (!name) {
      throw new BadRequestException('Name is required');
    }
    return this.bgmService.upload(file, name, category || MusicCategory.OTHER);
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
    } catch (err: any) {
      res.status(502).json({ message: 'Musiqi faylı əlçatan deyil', error: err?.message });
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
    @Param('id') id: string,
    @Body() body: { name?: string; category?: MusicCategory },
  ) {
    return this.bgmService.update(id, body);
  }

  @Patch(':id/toggle')
  @RequirePermission('cms.write')
  async toggle(@Param('id') id: string) {
    return this.bgmService.toggleActive(id);
  }

  @Patch('reorder/bulk')
  @RequirePermission('cms.write')
  async reorder(@Body() body: { ids: string[] }) {
    if (!Array.isArray(body?.ids) || body.ids.length === 0) {
      throw new BadRequestException('ids array is required and must not be empty');
    }
    await this.bgmService.reorder(body.ids);
    return { success: true };
  }

  @Delete(':id')
  @RequirePermission('cms.write')
  async remove(@Param('id') id: string) {
    await this.bgmService.remove(id);
    return { success: true };
  }
}
