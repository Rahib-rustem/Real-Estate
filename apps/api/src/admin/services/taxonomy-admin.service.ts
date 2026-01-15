import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TaxonomyItem, TaxonomyItemType } from '@apartments/database';
import { Repository } from 'typeorm';
import { CreateTaxonomyItemDto } from '../dto/create-taxonomy-item.dto';
import { UpdateTaxonomyItemDto } from '../dto/update-taxonomy-item.dto';

@Injectable()
export class TaxonomyAdminService {
  constructor(
    @InjectRepository(TaxonomyItem)
    private readonly taxonomyRepository: Repository<TaxonomyItem>,
  ) {}

  async getItems(type: TaxonomyItemType): Promise<TaxonomyItem[]> {
    return this.taxonomyRepository.find({
      where: { type },
      order: { createdAt: 'DESC' },
    });
  }

  async createItem(payload: CreateTaxonomyItemDto): Promise<TaxonomyItem> {
    const item = this.taxonomyRepository.create(payload);
    return this.taxonomyRepository.save(item);
  }

  async updateItem(id: string, payload: UpdateTaxonomyItemDto): Promise<TaxonomyItem> {
    const existing = await this.taxonomyRepository.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Taxonomy item not found');
    }
    const merged = this.taxonomyRepository.merge(existing, payload);
    return this.taxonomyRepository.save(merged);
  }

  async deleteItem(id: string): Promise<void> {
    const existing = await this.taxonomyRepository.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Taxonomy item not found');
    }
    await this.taxonomyRepository.remove(existing);
  }
}
