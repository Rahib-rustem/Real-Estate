import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ResidentialComplex, Listing } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';

@Injectable()
export class ResidentialComplexesService {
  constructor(
    @InjectRepository(ResidentialComplex)
    private residentialComplexesRepository: Repository<ResidentialComplex>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
  ) {}

  async findAll(onlyActive: boolean = true): Promise<ResidentialComplex[]> {
    const query = this.residentialComplexesRepository.createQueryBuilder('complex');

    if (onlyActive) {
      query.where('complex.status = :status', { status: 'active' });
    }

    const complexes = await query
      .orderBy('complex.listingCount', 'DESC')
      .addOrderBy('complex.createdAt', 'DESC')
      .getMany();

    return complexes;
  }

  async findFeatured(limit: number = 12): Promise<ResidentialComplex[]> {
    const complexes = await this.residentialComplexesRepository.find({
      where: { status: 'active' },
      order: {
        isFeatured: 'DESC',
        listingCount: 'DESC',
        viewCount: 'DESC',
      },
      take: limit,
    });

    return complexes;
  }

  async findOne(id: string): Promise<ResidentialComplex | null> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (complex) {
      // Increment view count
      await this.residentialComplexesRepository.update(id, {
        viewCount: complex.viewCount + 1,
      });
      complex.viewCount += 1;
    }

    return complex;
  }

  async getComplexListings(complexId: string): Promise<Listing[]> {
    const listings = await this.listingsRepository.find({
      where: {
        residentialComplexId: complexId,
        status: ListingStatus.PUBLISHED,
      },
      relations: ['address', 'media', 'owner'],
      order: {
        createdAt: 'DESC',
      },
    });

    return listings;
  }

  async updateListingCount(complexId: string): Promise<void> {
    const count = await this.listingsRepository.count({
      where: {
        residentialComplexId: complexId,
        status: ListingStatus.PUBLISHED,
      },
    });

    await this.residentialComplexesRepository.update(complexId, {
      listingCount: count,
    });
  }

  // Admin CRUD operations
  async create(data: any): Promise<ResidentialComplex> {
    const complex = this.residentialComplexesRepository.create({
      ...data,
      listingCount: 0,
      viewCount: 0,
    } as Partial<ResidentialComplex>);

    return this.residentialComplexesRepository.save(complex);
  }

  async update(id: string, data: any): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    Object.assign(complex, data);
    return await this.residentialComplexesRepository.save(complex);
  }

  async delete(id: string): Promise<void> {
    await this.residentialComplexesRepository.delete(id);
  }

  async toggleFeatured(id: string): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    complex.isFeatured = !complex.isFeatured;
    return await this.residentialComplexesRepository.save(complex);
  }

  async updateStatus(id: string, status: string): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    complex.status = status as any;
    return await this.residentialComplexesRepository.save(complex);
  }
}
