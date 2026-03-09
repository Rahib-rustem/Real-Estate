import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Param,
  Query,
  Body,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ResidentialComplexesService } from './residential-complexes.service';
import {
  CreateResidentialComplexDto,
  UpdateResidentialComplexDto,
  UpdateComplexStatusDto,
} from './dto/residential-complexes.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Cache } from '../common/caching/cache.decorator';
import { CacheInvalidationService } from '../common/caching/cache-invalidation.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';

@ApiTags('residential-complexes')
@Controller('residential-complexes')
export class ResidentialComplexesController {
  constructor(private readonly residentialComplexesService: ResidentialComplexesService) {}

  @Get()
  @Public()
  @Cache(43200000) // 12 hours
  @ApiOperation({ summary: 'Get all residential complexes (public)' })
  async findAll() {
    return this.residentialComplexesService.findAll(true);
  }

  @Get('featured')
  @Public()
  @Cache(43200000) // 12 hours
  @ApiOperation({
    summary: 'Get featured residential complexes (public), random order, dynamic count',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Optional cap; if omitted, returns all active (shuffled)',
  })
  async getFeatured(@Query('limit') limit?: string) {
    const cap = limit ? parseInt(limit, 10) : undefined;
    return this.residentialComplexesService.findFeatured(cap);
  }

  @Get(':id')
  @Public()
  @Cache(43200000) // 12 hours
  @ApiOperation({ summary: 'Get residential complex by ID (public)' })
  async findOne(@Param('id') id: string) {
    return this.residentialComplexesService.findOne(id);
  }

  @Get(':id/listings')
  @Public()
  @Cache(300000) // 5 minutes (listings change more often)
  @ApiOperation({ summary: 'Get all listings from a residential complex (public)' })
  async getComplexListings(@Param('id') id: string) {
    const listings = await this.residentialComplexesService.getComplexListings(id);

    return {
      data: listings,
      total: listings.length,
      page: 1,
      limit: listings.length,
      totalPages: 1,
    };
  }
}

// Admin endpoints
@ApiTags('admin-residential-complexes')
@Controller('admin/residential-complexes')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminResidentialComplexesController {
  constructor(
    private readonly residentialComplexesService: ResidentialComplexesService,
    private readonly cacheInvalidationService: CacheInvalidationService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all residential complexes (admin)' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  async findAll(@Query('includeInactive') includeInactive?: string) {
    const includeAll = includeInactive === 'true';
    return this.residentialComplexesService.findAll(!includeAll);
  }

  @Post()
  @ApiOperation({ summary: 'Create residential complex (admin)' })
  async create(@Request() req, @Body() data: CreateResidentialComplexDto) {
    const result = await this.residentialComplexesService.create(data, req.user?.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update residential complex (admin)' })
  async update(@Request() req, @Param('id') id: string, @Body() data: UpdateResidentialComplexDto) {
    const result = await this.residentialComplexesService.update(id, data, req.user?.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete residential complex (admin)' })
  async delete(@Request() req, @Param('id') id: string) {
    await this.residentialComplexesService.delete(id, req.user?.id);
    await this.cacheInvalidationService.invalidate();
    return { message: 'Complex deleted successfully' };
  }

  @Patch(':id/feature')
  @ApiOperation({ summary: 'Toggle featured status (admin)' })
  async toggleFeatured(@Request() req, @Param('id') id: string) {
    const result = await this.residentialComplexesService.toggleFeatured(id, req.user?.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update complex status (admin)' })
  async updateStatus(
    @Request() req,
    @Param('id') id: string,
    @Body() body: UpdateComplexStatusDto,
  ) {
    const result = await this.residentialComplexesService.updateStatus(id, body.status, req.user?.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }
}
