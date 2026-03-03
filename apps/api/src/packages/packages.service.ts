import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Package, PackageType, PackageTier } from '@apartments/database';
import { AuditLogService } from '../audit/audit-log.service';
import { AuditModule } from '@apartments/database';

// Pre-configured package definitions matching industry standards
const PACKAGE_DEFINITIONS = {
  residential_complex: [
    {
      tier: PackageTier.BASIC,
      name: 'Basic Package',
      nameAz: 'Sadə paket',
      price: 600,
      durationDays: 30,
      serviceBalance: 300,
      discountPercent: 0,
      features: [
        'Branded page in Residential Complexes section',
        '"Kompleks" badge on listing cards',
        'Agency page in Agencies section',
        'Dedicated row in search results',
        'Personal support service',
      ],
      description: 'Basic package for residential complexes',
      descriptionAz: 'Yaşayış kompleksləri üçün sadə paket',
    },
    {
      tier: PackageTier.SILVER,
      name: 'Silver Package',
      nameAz: 'Gümüş Paket',
      price: 1000,
      durationDays: 30,
      serviceBalance: 600,
      discountPercent: 10,
      features: [
        'Branded page in Residential Complexes section',
        '"Kompleks" badge on listing cards',
        'Agency page in Agencies section',
        'Dedicated row in search results',
        '10% discount on paid services',
        'Personal support service',
      ],
      description: 'Silver package for residential complexes with 10% discount',
      descriptionAz: 'Yaşayış kompleksləri üçün 10% endirimli gümüş paket',
    },
    {
      tier: PackageTier.GOLD,
      name: 'Gold Package',
      nameAz: 'Qızıl Paket',
      price: 1400,
      durationDays: 30,
      serviceBalance: 1000,
      discountPercent: 15,
      features: [
        'Branded page in Residential Complexes section',
        '"Kompleks" badge on listing cards',
        'Agency page in Agencies section',
        'Dedicated row in search results',
        '15% discount on paid services',
        'Personal support service',
      ],
      description: 'Gold package for residential complexes with 15% discount',
      descriptionAz: 'Yaşayış kompleksləri üçün 15% endirimli qızıl paket',
    },
    {
      tier: PackageTier.PLATINUM,
      name: 'Platinum Package',
      nameAz: 'Platin Paket',
      price: 1800,
      durationDays: 30,
      serviceBalance: 1500,
      discountPercent: 20,
      features: [
        'Branded page in Residential Complexes section',
        '"Kompleks" badge on listing cards',
        'Agency page in Agencies section',
        'Dedicated row in search results',
        '20% discount on paid services',
        'Personal support service',
      ],
      description: 'Platinum package for residential complexes with 20% discount',
      descriptionAz: 'Yaşayış kompleksləri üçün 20% endirimli platin paket',
    },
  ],
  agency: [
    {
      tier: PackageTier.BASIC,
      name: 'Basic Package',
      nameAz: 'Sadə paket',
      price: 300,
      durationDays: 30,
      serviceBalance: 150,
      listingBalance: 75,
      discountPercent: 0,
      features: [
        'Branded page in Agencies section',
        '"Agentlik" badge on listing cards',
        'Personal support service',
      ],
      description: 'Basic package for agencies',
      descriptionAz: 'Agentliklər üçün sadə paket',
    },
    {
      tier: PackageTier.SILVER,
      name: 'Silver Package',
      nameAz: 'Gümüş Paket',
      price: 500,
      durationDays: 30,
      serviceBalance: 250,
      listingBalance: 150,
      discountPercent: 0,
      features: [
        'Branded page in Agencies section',
        '"Agentlik" badge on listing cards',
        'More listings included',
        'Personal support service',
      ],
      description: 'Silver package for agencies with more listings',
      descriptionAz: 'Agentliklər üçün daha çox elanlı gümüş paket',
    },
    {
      tier: PackageTier.GOLD,
      name: 'Gold Package',
      nameAz: 'Qızıl Paket',
      price: 1000,
      durationDays: 30,
      serviceBalance: 500,
      listingBalance: 400,
      discountPercent: 10,
      features: [
        'Branded page in Agencies section',
        '"Agentlik" badge on listing cards',
        '10% discount on paid services',
        'Personal support service',
      ],
      description: 'Gold package for agencies with 10% discount',
      descriptionAz: 'Agentliklər üçün 10% endirimli qızıl paket',
    },
    {
      tier: PackageTier.PLATINUM,
      name: 'Platinum Package',
      nameAz: 'Platin Paket',
      price: 1500,
      durationDays: 30,
      serviceBalance: 1000,
      listingBalance: 500,
      discountPercent: 15,
      features: [
        'Branded page in Agencies section',
        '"Agentlik" badge on listing cards',
        '15% discount on paid services',
        'Personal support service',
      ],
      description: 'Platinum package for agencies with 15% discount',
      descriptionAz: 'Agentliklər üçün 15% endirimli platin paket',
    },
  ],
  individual_agent: [
    {
      tier: PackageTier.TRIAL,
      name: 'Free Trial',
      nameAz: 'Pulsuz Sınaq',
      price: 0,
      durationDays: 10,
      serviceBalance: 0,
      listingBalance: 5,
      discountPercent: 0,
      features: ['Elan kvotası (Vasitəçi kimi)', 'Promosiyalar üçün şəxsi balans'],
      description: 'Free trial for individual agents',
      descriptionAz: 'Fərdi agentlər üçün pulsuz sınaq',
    },
    {
      tier: PackageTier.BASIC,
      name: 'Basic Package',
      nameAz: 'Sadə paket',
      price: 30,
      durationDays: 30,
      serviceBalance: 0,
      listingBalance: 15,
      discountPercent: 0,
      features: ['Elan kvotası', 'Vasitəçi (agent) kimi elan yerləşdirmə'],
      description: 'Basic package for individual agents',
      descriptionAz: 'Fərdi agentlər üçün sadə paket',
    },
    {
      tier: PackageTier.SILVER,
      name: 'Silver Package',
      nameAz: 'Gümüş Paket',
      price: 60,
      durationDays: 30,
      serviceBalance: 0,
      listingBalance: 40,
      discountPercent: 0,
      features: ['Daha çox elan kvotası', 'Vasitəçi kimi elan yerləşdirmə'],
      description: 'Silver package for individual agents',
      descriptionAz: 'Fərdi agentlər üçün gümüş paket',
    },
    {
      tier: PackageTier.GOLD,
      name: 'Gold Package',
      nameAz: 'Qızıl Paket',
      price: 100,
      durationDays: 30,
      serviceBalance: 0,
      listingBalance: 80,
      discountPercent: 0,
      features: ['Geniş elan kvotası', 'Vasitəçi kimi elan yerləşdirmə'],
      description: 'Gold package for individual agents',
      descriptionAz: 'Fərdi agentlər üçün qızıl paket',
    },
    {
      tier: PackageTier.PLATINUM,
      name: 'Platinum Package',
      nameAz: 'Platin Paket',
      price: 150,
      durationDays: 30,
      serviceBalance: 0,
      listingBalance: 150,
      discountPercent: 0,
      features: ['Maksimum elan kvotası', 'Vasitəçi kimi elan yerləşdirmə'],
      description: 'Platinum package for individual agents',
      descriptionAz: 'Fərdi agentlər üçün platin paket',
    },
  ],
};

@Injectable()
export class PackagesService {
  constructor(
    @InjectRepository(Package)
    private readonly packageRepository: Repository<Package>,
    private readonly auditLogService: AuditLogService,
  ) {}

  /**
   * Initialize packages in database (run once to seed packages)
   */
  async initializePackages(): Promise<void> {
    for (const [type, packages] of Object.entries(PACKAGE_DEFINITIONS)) {
      for (const pkgDef of packages) {
        const existing = await this.packageRepository.findOne({
          where: {
            type: type as PackageType,
            tier: pkgDef.tier,
          },
        });

        if (!existing) {
          const pkg = this.packageRepository.create({
            type: type as PackageType,
            tier: pkgDef.tier,
            name: pkgDef.name,
            nameAz: pkgDef.nameAz,
            price: pkgDef.price,
            durationDays: pkgDef.durationDays,
            serviceBalance: pkgDef.serviceBalance,
            listingBalance: 'listingBalance' in pkgDef ? pkgDef.listingBalance : undefined,
            discountPercent: pkgDef.discountPercent,
            features: pkgDef.features,
            description: pkgDef.description,
            descriptionAz: pkgDef.descriptionAz,
            isActive: true,
          });

          await this.packageRepository.save(pkg);
        }
      }
    }
  }

  /**
   * Get all available packages by type
   */
  async findAll(type?: PackageType): Promise<Package[]> {
    const where: { isActive: boolean; type?: PackageType } = { isActive: true };
    if (type) {
      where.type = type;
    }
    return this.packageRepository.find({
      where,
      order: { type: 'ASC', tier: 'ASC' },
    });
  }

  /**
   * Get package by ID
   */
  async findOne(id: string): Promise<Package> {
    const pkg = await this.packageRepository.findOne({
      where: { id, isActive: true },
    });

    if (!pkg) {
      throw new NotFoundException(`Package with ID ${id} not found`);
    }

    return pkg;
  }

  /**
   * Get package by type and tier
   */
  async findByTypeAndTier(type: PackageType, tier: PackageTier): Promise<Package> {
    const pkg = await this.packageRepository.findOne({
      where: { type, tier, isActive: true },
    });

    if (!pkg) {
      throw new NotFoundException(`Package ${type}/${tier} not found`);
    }

    return pkg;
  }

  /**
   * Create a new package (admin only)
   */
  async create(data: Partial<Package>, adminId?: string): Promise<Package> {
    // Validate duration
    if (data.durationDays && ![10, 30, 60, 90].includes(data.durationDays)) {
      throw new BadRequestException('Duration must be 10, 30, 60, or 90 days');
    }

    // Validate discount
    if (data.discountPercent && ![0, 10, 15, 20].includes(data.discountPercent)) {
      throw new BadRequestException('Discount must be 0, 10, 15, or 20 percent');
    }

    // Individual agent packages have no service balance
    if (data.type === PackageType.INDIVIDUAL_AGENT) {
      data.serviceBalance = 0;
    }

    const pkg = this.packageRepository.create(data);
    const saved = await this.packageRepository.save(pkg);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.TRANSACTIONS,
        action: 'created',
        entityType: 'package',
        entityId: saved.id,
        entityName: saved.name,
      });
    }
    return saved;
  }

  /**
   * Update package (admin only)
   */
  async update(id: string, data: Partial<Package>, adminId?: string): Promise<Package> {
    const pkg = await this.findOne(id);

    // Validate duration if provided
    if (data.durationDays && ![10, 30, 60, 90].includes(data.durationDays)) {
      throw new BadRequestException('Duration must be 10, 30, 60, or 90 days');
    }

    // Validate discount if provided
    if (data.discountPercent !== undefined && ![0, 10, 15, 20].includes(data.discountPercent)) {
      throw new BadRequestException('Discount must be 0, 10, 15, or 20 percent');
    }

    // Individual agent packages have no service balance
    const targetType = data.type ?? pkg.type;
    if (targetType === PackageType.INDIVIDUAL_AGENT) {
      data.serviceBalance = 0;
    }

    Object.assign(pkg, data);
    const saved = await this.packageRepository.save(pkg);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.TRANSACTIONS,
        action: 'updated',
        entityType: 'package',
        entityId: id,
        entityName: saved.name,
      });
    }
    return saved;
  }

  /**
   * Deactivate package (admin only)
   */
  async deactivate(id: string, adminId?: string): Promise<Package> {
    const pkg = await this.findOne(id);
    const name = pkg.name;
    pkg.isActive = false;
    const saved = await this.packageRepository.save(pkg);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.TRANSACTIONS,
        action: 'deleted',
        entityType: 'package',
        entityId: id,
        entityName: name,
        actionDescription: 'Package deactivated',
      });
    }
    return saved;
  }
}
