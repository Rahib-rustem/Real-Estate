import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TaxonomyItem, TaxonomyItemType, AuditModule } from '@apartments/database';
import { Repository } from 'typeorm';
import { CreateTaxonomyItemDto } from '../dto/create-taxonomy-item.dto';
import { UpdateTaxonomyItemDto } from '../dto/update-taxonomy-item.dto';
import { AuditLogService } from '../../audit/audit-log.service';

@Injectable()
export class TaxonomyAdminService {
  constructor(
    @InjectRepository(TaxonomyItem)
    private readonly taxonomyRepository: Repository<TaxonomyItem>,
    private readonly auditLogService: AuditLogService,
  ) {}

  async getItems(type: TaxonomyItemType): Promise<TaxonomyItem[]> {
    return this.taxonomyRepository.find({
      where: { type },
      order: { createdAt: 'DESC' },
    });
  }

  async createItem(payload: CreateTaxonomyItemDto, adminId: string): Promise<TaxonomyItem> {
    const item = this.taxonomyRepository.create(payload);
    const saved = await this.taxonomyRepository.save(item);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'created',
      entityType: 'taxonomy_item',
      entityId: saved.id,
      entityName: saved.name || saved.key,
    });
    return saved;
  }

  async updateItem(
    id: string,
    payload: UpdateTaxonomyItemDto,
    adminId: string,
  ): Promise<TaxonomyItem> {
    const existing = await this.taxonomyRepository.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Taxonomy item not found');
    }
    const merged = this.taxonomyRepository.merge(existing, payload);
    const saved = await this.taxonomyRepository.save(merged);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'updated',
      entityType: 'taxonomy_item',
      entityId: id,
      entityName: saved.name || saved.key,
    });
    return saved;
  }

  async deleteItem(id: string, adminId: string): Promise<void> {
    const existing = await this.taxonomyRepository.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Taxonomy item not found');
    }
    const name = existing.name || existing.key;
    await this.taxonomyRepository.remove(existing);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'deleted',
      entityType: 'taxonomy_item',
      entityId: id,
      entityName: name,
    });
  }
}
