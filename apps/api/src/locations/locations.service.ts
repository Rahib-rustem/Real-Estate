import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { City, District, Township } from '@apartments/database';

@Injectable()
export class LocationsService {
  constructor(
    @InjectRepository(City)
    private citiesRepository: Repository<City>,
    @InjectRepository(District)
    private districtsRepository: Repository<District>,
    @InjectRepository(Township)
    private townshipsRepository: Repository<Township>,
  ) {}

  async getAllCities(): Promise<City[]> {
    return this.citiesRepository.find({
      order: { name: 'ASC' },
    });
  }

  async getCityById(id: string): Promise<City | null> {
    return this.citiesRepository.findOne({
      where: { id },
      relations: ['districts'],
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
      relations: ['townships'],
    });
  }

  async getTownshipsByDistrict(districtId: string): Promise<Township[]> {
    return this.townshipsRepository.find({
      where: { districtId },
      order: { name: 'ASC' },
    });
  }

  async getTownshipsByCity(cityId: string): Promise<Township[]> {
    return this.townshipsRepository.find({
      where: { cityId },
      order: { name: 'ASC' },
    });
  }
}

