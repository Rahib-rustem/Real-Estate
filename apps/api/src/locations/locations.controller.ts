import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  LocationsService,
  CreateCityDto,
  UpdateCityDto,
  CreateDistrictDto,
  UpdateDistrictDto,
  CreateTownshipDto,
  UpdateTownshipDto,
} from './locations.service';
import { Public } from '../auth/decorators/public.decorator';
import { Cache } from '../common/caching/cache.decorator';
import { CacheInvalidationService } from '../common/caching/cache-invalidation.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../admin/guards/permission.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer, AdminUser } from '@apartments/database';

@ApiTags('locations')
@Controller('locations')
export class LocationsController {
  constructor(
    private readonly locationsService: LocationsService,
    private readonly cacheInvalidationService: CacheInvalidationService,
  ) {}

  // Public read endpoints
  // Specific routes must come before parameterized routes
  @Get('metro-stations')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all metro stations' })
  async getAllMetroStations() {
    return this.locationsService.getAllMetroStations();
  }

  @Get('landmarks')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all landmarks' })
  async getAllLandmarks() {
    return this.locationsService.getAllLandmarks();
  }

  @Get('cities')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all cities' })
  async getAllCities() {
    return this.locationsService.getAllCities();
  }

  @Get('districts')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all districts' })
  async getAllDistricts() {
    return this.locationsService.getAllDistricts();
  }

  @Get('townships')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all townships' })
  async getAllTownships() {
    return this.locationsService.getAllTownships();
  }

  @Get('cities/:cityId/districts')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all districts for a city' })
  async getDistrictsByCity(@Param('cityId') cityId: string) {
    return this.locationsService.getDistrictsByCity(cityId);
  }

  @Get('cities/:cityId/townships')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all townships for a city (when city has no districts)' })
  async getTownshipsByCity(@Param('cityId') cityId: string) {
    return this.locationsService.getTownshipsByCity(cityId);
  }

  @Get('cities/:cityId/has-locations')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Check if city has districts or townships' })
  async cityHasDistrictsOrTownships(@Param('cityId') cityId: string) {
    const hasLocations = await this.locationsService.cityHasDistrictsOrTownships(cityId);
    return { hasLocations };
  }

  @Get('cities/:cityId')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get city by ID' })
  async getCityById(@Param('cityId') cityId: string) {
    return this.locationsService.getCityById(cityId);
  }

  @Get('districts/:districtId/townships')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get all townships for a district' })
  async getTownshipsByDistrict(@Param('districtId') districtId: string) {
    return this.locationsService.getTownshipsByDistrict(districtId);
  }

  @Get('districts/:districtId')
  @Public()
  @Cache(86400000) // 24 hours
  @ApiOperation({ summary: 'Get district by ID' })
  async getDistrictById(@Param('districtId') districtId: string) {
    return this.locationsService.getDistrictById(districtId);
  }

  // Admin CRUD endpoints for Cities
  @Post('admin/cities')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.create')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new city (Admin only)' })
  async createCity(@Body() dto: CreateCityDto, @CurrentUser() admin: Customer | AdminUser) {
    const result = await this.locationsService.createCity(dto, admin.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Put('admin/cities/:id')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.update')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a city (Admin only)' })
  async updateCity(
    @Param('id') id: string,
    @Body() dto: UpdateCityDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    const result = await this.locationsService.updateCity(id, dto, admin.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Delete('admin/cities/:id')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.delete')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a city (Admin only)' })
  async deleteCity(@Param('id') id: string, @CurrentUser() admin: Customer | AdminUser) {
    await this.locationsService.deleteCity(id, admin.id);
    await this.cacheInvalidationService.invalidate();
    return { message: 'City deleted successfully' };
  }

  // Admin CRUD endpoints for Districts
  @Post('admin/districts')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.create')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new district (Admin only)' })
  async createDistrict(@Body() dto: CreateDistrictDto, @CurrentUser() admin: Customer | AdminUser) {
    const result = await this.locationsService.createDistrict(dto, admin.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Put('admin/districts/:id')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.update')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a district (Admin only)' })
  async updateDistrict(
    @Param('id') id: string,
    @Body() dto: UpdateDistrictDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    const result = await this.locationsService.updateDistrict(id, dto, admin.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Delete('admin/districts/:id')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.delete')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a district (Admin only)' })
  async deleteDistrict(@Param('id') id: string, @CurrentUser() admin: Customer | AdminUser) {
    await this.locationsService.deleteDistrict(id, admin.id);
    await this.cacheInvalidationService.invalidate();
    return { message: 'District deleted successfully' };
  }

  // Admin CRUD endpoints for Townships
  @Post('admin/townships')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.create')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new township (Admin only)' })
  async createTownship(@Body() dto: CreateTownshipDto, @CurrentUser() admin: Customer | AdminUser) {
    const result = await this.locationsService.createTownship(dto, admin.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Put('admin/townships/:id')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.update')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a township (Admin only)' })
  async updateTownship(
    @Param('id') id: string,
    @Body() dto: UpdateTownshipDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    const result = await this.locationsService.updateTownship(id, dto, admin.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Delete('admin/townships/:id')
  @UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
  @RequirePermission('locations.delete')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a township (Admin only)' })
  async deleteTownship(@Param('id') id: string, @CurrentUser() admin: Customer | AdminUser) {
    await this.locationsService.deleteTownship(id, admin.id);
    await this.cacheInvalidationService.invalidate();
    return { message: 'Township deleted successfully' };
  }
}
