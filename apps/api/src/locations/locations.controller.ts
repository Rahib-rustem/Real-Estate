import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { LocationsService } from './locations.service';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('locations')
@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get('cities')
  @Public()
  @ApiOperation({ summary: 'Get all cities' })
  async getAllCities() {
    return this.locationsService.getAllCities();
  }

  @Get('cities/:cityId')
  @Public()
  @ApiOperation({ summary: 'Get city by ID' })
  async getCityById(@Param('cityId') cityId: string) {
    return this.locationsService.getCityById(cityId);
  }

  @Get('cities/:cityId/districts')
  @Public()
  @ApiOperation({ summary: 'Get all districts for a city' })
  async getDistrictsByCity(@Param('cityId') cityId: string) {
    return this.locationsService.getDistrictsByCity(cityId);
  }

  @Get('districts/:districtId')
  @Public()
  @ApiOperation({ summary: 'Get district by ID' })
  async getDistrictById(@Param('districtId') districtId: string) {
    return this.locationsService.getDistrictById(districtId);
  }

  @Get('districts/:districtId/townships')
  @Public()
  @ApiOperation({ summary: 'Get all townships for a district' })
  async getTownshipsByDistrict(@Param('districtId') districtId: string) {
    return this.locationsService.getTownshipsByDistrict(districtId);
  }

  @Get('cities/:cityId/townships')
  @Public()
  @ApiOperation({ summary: 'Get all townships for a city (when city has no districts)' })
  async getTownshipsByCity(@Param('cityId') cityId: string) {
    return this.locationsService.getTownshipsByCity(cityId);
  }
}

