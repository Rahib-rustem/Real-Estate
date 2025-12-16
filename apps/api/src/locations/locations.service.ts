import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { City, District, Township, MetroStation, Landmark } from '@apartments/database';

export interface CreateCityDto {
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateCityDto {
  name?: string;
  latitude?: number;
  longitude?: number;
}

export interface CreateDistrictDto {
  cityId: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateDistrictDto {
  name?: string;
  latitude?: number;
  longitude?: number;
}

export interface CreateTownshipDto {
  cityId?: string;
  districtId?: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateTownshipDto {
  name?: string;
  latitude?: number;
  longitude?: number;
  cityId?: string;
  districtId?: string;
}

@Injectable()
export class LocationsService {
  constructor(
    @InjectRepository(City)
    private citiesRepository: Repository<City>,
    @InjectRepository(District)
    private districtsRepository: Repository<District>,
    @InjectRepository(Township)
    private townshipsRepository: Repository<Township>,
    @InjectRepository(MetroStation)
    private metroStationsRepository: Repository<MetroStation>,
    @InjectRepository(Landmark)
    private landmarksRepository: Repository<Landmark>,
  ) {}

  // Public read methods
  async getAllCities(): Promise<City[]> {
    return this.citiesRepository.find({
      order: { name: 'ASC' },
    });
  }

  async getCityById(id: string): Promise<City | null> {
    return this.citiesRepository.findOne({
      where: { id },
      relations: ['districts', 'townships'],
    });
  }

  async getAllDistricts(): Promise<District[]> {
    return this.districtsRepository.find({
      order: { name: 'ASC' },
      relations: ['city'],
    });
  }

  async getDistrictsByCity(cityId: string): Promise<District[]> {
    return this.districtsRepository.find({
      where: { cityId },
      order: { name: 'ASC' },
    });
  }

  async getDistrictById(id: string): Promise<District | null> {
    return this.districtsRepository.findOne({
      where: { id },
      relations: ['townships', 'city'],
    });
  }

  async getTownshipsByDistrict(districtId: string): Promise<Township[]> {
    return this.townshipsRepository.find({
      where: { districtId },
      order: { name: 'ASC' },
    });
  }

  async getAllTownships(): Promise<Township[]> {
    return this.townshipsRepository.find({
      order: { name: 'ASC' },
      relations: ['city', 'district'],
    });
  }

  async getTownshipsByCity(cityId: string): Promise<Township[]> {
    return this.townshipsRepository.find({
      where: { cityId },
      order: { name: 'ASC' },
    });
  }

  // Admin CRUD methods for Cities
  async createCity(dto: CreateCityDto): Promise<City> {
    const city = this.citiesRepository.create(dto);
    return this.citiesRepository.save(city);
  }

  async updateCity(id: string, dto: UpdateCityDto): Promise<City> {
    const city = await this.citiesRepository.findOne({ where: { id } });
    if (!city) {
      throw new NotFoundException(`City with ID ${id} not found`);
    }
    Object.assign(city, dto);
    return this.citiesRepository.save(city);
  }

  async deleteCity(id: string): Promise<void> {
    const city = await this.citiesRepository.findOne({ where: { id } });
    if (!city) {
      throw new NotFoundException(`City with ID ${id} not found`);
    }
    await this.citiesRepository.remove(city);
  }

  // Admin CRUD methods for Districts
  async createDistrict(dto: CreateDistrictDto): Promise<District> {
    // Verify city exists
    const city = await this.citiesRepository.findOne({ where: { id: dto.cityId } });
    if (!city) {
      throw new NotFoundException(`City with ID ${dto.cityId} not found`);
    }
    const district = this.districtsRepository.create(dto);
    return this.districtsRepository.save(district);
  }

  async updateDistrict(id: string, dto: UpdateDistrictDto): Promise<District> {
    const district = await this.districtsRepository.findOne({ where: { id } });
    if (!district) {
      throw new NotFoundException(`District with ID ${id} not found`);
    }
    Object.assign(district, dto);
    return this.districtsRepository.save(district);
  }

  async deleteDistrict(id: string): Promise<void> {
    const district = await this.districtsRepository.findOne({ where: { id } });
    if (!district) {
      throw new NotFoundException(`District with ID ${id} not found`);
    }
    await this.districtsRepository.remove(district);
  }

  // Admin CRUD methods for Townships
  async createTownship(dto: CreateTownshipDto): Promise<Township> {
    // Validate that either cityId or districtId is provided
    if (!dto.cityId && !dto.districtId) {
      throw new BadRequestException('Either cityId or districtId must be provided');
    }

    // If districtId is provided, verify district exists
    if (dto.districtId) {
      const district = await this.districtsRepository.findOne({ where: { id: dto.districtId } });
      if (!district) {
        throw new NotFoundException(`District with ID ${dto.districtId} not found`);
      }
    }

    // If cityId is provided, verify city exists
    if (dto.cityId) {
      const city = await this.citiesRepository.findOne({ where: { id: dto.cityId } });
      if (!city) {
        throw new NotFoundException(`City with ID ${dto.cityId} not found`);
      }
    }

    const township = this.townshipsRepository.create(dto);
    return this.townshipsRepository.save(township);
  }

  async updateTownship(id: string, dto: UpdateTownshipDto): Promise<Township> {
    const township = await this.townshipsRepository.findOne({ where: { id } });
    if (!township) {
      throw new NotFoundException(`Township with ID ${id} not found`);
    }

    // If districtId is being updated, verify district exists
    if (dto.districtId) {
      const district = await this.districtsRepository.findOne({ where: { id: dto.districtId } });
      if (!district) {
        throw new NotFoundException(`District with ID ${dto.districtId} not found`);
      }
    }

    // If cityId is being updated, verify city exists
    if (dto.cityId) {
      const city = await this.citiesRepository.findOne({ where: { id: dto.cityId } });
      if (!city) {
        throw new NotFoundException(`City with ID ${dto.cityId} not found`);
      }
    }

    Object.assign(township, dto);
    return this.townshipsRepository.save(township);
  }

  async deleteTownship(id: string): Promise<void> {
    const township = await this.townshipsRepository.findOne({ where: { id } });
    if (!township) {
      throw new NotFoundException(`Township with ID ${id} not found`);
    }
    await this.townshipsRepository.remove(township);
  }

  // Metro Stations methods
  async getAllMetroStations(): Promise<MetroStation[]> {
    return this.metroStationsRepository.find({
      order: { name: 'ASC' },
    });
  }

  // Landmarks methods
  async getAllLandmarks(): Promise<Landmark[]> {
    return this.landmarksRepository.find({
      order: { name: 'ASC' },
    });
  }

  // Helper method to check if city has districts or townships
  async cityHasDistrictsOrTownships(cityId: string): Promise<boolean> {
    const districts = await this.districtsRepository.count({ where: { cityId } });
    const townships = await this.townshipsRepository.count({ where: { cityId } });
    return districts > 0 || townships > 0;
  }
}

