import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CmsAdminService } from '../services/cms-admin.service';
import { Public } from '../../auth/decorators/public.decorator';
import { Cache } from '../../common/caching/cache.decorator';

@ApiTags('public-cms')
@Controller('cms')
export class PublicCmsController {
  constructor(private readonly cmsService: CmsAdminService) {}

  @Get('pages/:slug')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get published CMS page by slug (public)' })
  async getPageBySlug(@Param('slug') slug: string) {
    return this.cmsService.getPageBySlug(slug);
  }

  @Get('pages')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all published CMS pages (public, for sitemap)' })
  async getAllPublishedPages() {
    return this.cmsService.getAllPublishedPages();
  }
}
