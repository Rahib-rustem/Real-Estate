import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CmsPage,
  Banner,
  EmailTemplate,
  SmsTemplate,
  PageStatus,
  BannerStatus,
  BannerPosition,
  EmailTemplateType,
  SmsTemplateType,
} from '@apartments/database';
import { AuditLogService } from '../../audit/audit-log.service';
import { AuditModule } from '@apartments/database';

@Injectable()
export class CmsAdminService {
  constructor(
    @InjectRepository(CmsPage)
    private cmsPageRepository: Repository<CmsPage>,
    @InjectRepository(Banner)
    private bannerRepository: Repository<Banner>,
    @InjectRepository(EmailTemplate)
    private emailTemplateRepository: Repository<EmailTemplate>,
    @InjectRepository(SmsTemplate)
    private smsTemplateRepository: Repository<SmsTemplate>,
    private readonly auditLogService: AuditLogService,
  ) {}

  // ==================== CMS PAGES ====================

  async getAllPages(filters: {
    page?: number;
    limit?: number;
    status?: PageStatus;
    search?: string;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.cmsPageRepository
      .createQueryBuilder('page')
      .leftJoinAndSelect('page.author', 'author');

    if (filters.status) {
      queryBuilder.andWhere('page.status = :status', { status: filters.status });
    }

    if (filters.search) {
      queryBuilder.andWhere('(page.title LIKE :search OR page.content LIKE :search)', {
        search: `%${filters.search}%`,
      });
    }

    queryBuilder.orderBy('page.displayOrder', 'ASC').addOrderBy('page.createdAt', 'DESC');

    queryBuilder.skip(skip).take(limit);

    const [pages, total] = await queryBuilder.getManyAndCount();

    return {
      data: pages,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getPageById(id: string) {
    const page = await this.cmsPageRepository.findOne({
      where: { id },
      relations: ['author'],
    });

    if (!page) {
      throw new NotFoundException('Page not found');
    }

    return page;
  }

  async getPageBySlug(slug: string) {
    const page = await this.cmsPageRepository.findOne({
      where: { slug, status: PageStatus.PUBLISHED },
      relations: ['author'],
    });

    if (!page) {
      // Page not found - this is expected for non-existent slugs
      // Throw NotFoundException which will return 404 to client
      throw new NotFoundException(`CMS page with slug "${slug}" not found`);
    }

    // Increment view count
    page.viewCount += 1;
    await this.cmsPageRepository.save(page);

    return page;
  }

  async createPage(
    adminUserId: string,
    pageData: {
      title: string;
      slug: string;
      excerpt?: string;
      content: string;
      status?: PageStatus;
      metaTitle?: string;
      metaDescription?: string;
      metaKeywords?: string;
      featuredImage?: string;
      isFeatured?: boolean;
      displayOrder?: number;
    },
  ) {
    // Check if slug already exists
    const existing = await this.cmsPageRepository.findOne({
      where: { slug: pageData.slug },
    });

    if (existing) {
      throw new BadRequestException('Slug already exists');
    }

    const page = this.cmsPageRepository.create({
      title: pageData.title,
      slug: pageData.slug,
      excerpt: pageData.excerpt || null,
      content: pageData.content,
      status: pageData.status || PageStatus.DRAFT,
      metaTitle: pageData.metaTitle || null,
      metaDescription: pageData.metaDescription || null,
      metaKeywords: pageData.metaKeywords || null,
      featuredImage: pageData.featuredImage || null,
      isFeatured: pageData.isFeatured || false,
      displayOrder: pageData.displayOrder || 0,
      authorId: adminUserId,
      publishedAt: pageData.status === PageStatus.PUBLISHED ? new Date() : null,
    });

    const saved = await this.cmsPageRepository.save(page);
    await this.auditLogService.logAdminAction({
      adminId: adminUserId,
      module: AuditModule.OTHER,
      action: 'created',
      entityType: 'cms_page',
      entityId: saved.id,
      entityName: saved.title,
    });
    return saved;
  }

  async updatePage(id: string, updateData: Record<string, unknown>, adminId: string) {
    const page = await this.cmsPageRepository.findOne({ where: { id } });

    if (!page) {
      throw new NotFoundException('Page not found');
    }

    // If publishing for the first time
    if (updateData.status === PageStatus.PUBLISHED && !page.publishedAt) {
      updateData.publishedAt = new Date();
    }

    Object.assign(page, updateData);
    const saved = await this.cmsPageRepository.save(page);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'updated',
      entityType: 'cms_page',
      entityId: id,
      entityName: saved.title,
    });
    return saved;
  }

  async deletePage(id: string, adminId: string) {
    const page = await this.cmsPageRepository.findOne({ where: { id } });
    if (!page) throw new NotFoundException('Page not found');
    const title = page.title;
    const result = await this.cmsPageRepository.delete(id);
    if (result.affected === 0) throw new NotFoundException('Page not found');
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'deleted',
      entityType: 'cms_page',
      entityId: id,
      entityName: title,
    });
  }

  async incrementPageViews(id: string) {
    const page = await this.cmsPageRepository.findOne({ where: { id } });
    if (!page) {
      throw new NotFoundException('Page not found');
    }
    page.viewCount += 1;
    return this.cmsPageRepository.save(page);
  }

  async getAllPublishedPages() {
    return this.cmsPageRepository.find({
      where: { status: PageStatus.PUBLISHED },
      select: [
        'id',
        'slug',
        'title',
        'excerpt',
        'featuredImage',
        'isFeatured',
        'updatedAt',
        'createdAt',
        'publishedAt',
        'viewCount',
      ],
      order: { displayOrder: 'ASC', createdAt: 'DESC' },
    });
  }

  // ==================== BANNERS ====================

  async getAllBanners(filters: {
    page?: number;
    limit?: number;
    status?: BannerStatus;
    position?: string;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.bannerRepository
      .createQueryBuilder('banner')
      .leftJoinAndSelect('banner.createdBy', 'createdBy');

    if (filters.status) {
      queryBuilder.andWhere('banner.status = :status', { status: filters.status });
    }

    if (filters.position) {
      queryBuilder.andWhere('banner.position = :position', { position: filters.position });
    }

    queryBuilder
      .orderBy('banner.displayOrder', 'ASC')
      .addOrderBy('banner.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const [banners, total] = await queryBuilder.getManyAndCount();

    return {
      data: banners,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getBannerById(id: string) {
    const banner = await this.bannerRepository.findOne({
      where: { id },
      relations: ['createdBy'],
    });

    if (!banner) {
      throw new NotFoundException('Banner not found');
    }

    return banner;
  }

  async createBanner(
    adminUserId: string,
    bannerData: {
      title: string;
      description?: string;
      imageUrl: string;
      mobileImageUrl?: string;
      linkUrl?: string;
      position: string;
      status?: BannerStatus;
      displayOrder?: number;
      startDate?: Date;
      endDate?: Date;
      targetBlank?: boolean;
    },
  ) {
    const banner = this.bannerRepository.create({
      title: bannerData.title,
      description: bannerData.description,
      imageUrl: bannerData.imageUrl,
      mobileImageUrl: bannerData.mobileImageUrl,
      linkUrl: bannerData.linkUrl,
      position: bannerData.position as BannerPosition,
      status: bannerData.status,
      displayOrder: bannerData.displayOrder,
      startDate: bannerData.startDate,
      endDate: bannerData.endDate,
      targetBlank: bannerData.targetBlank,
      createdById: adminUserId,
    });

    const saved = await this.bannerRepository.save(banner);
    await this.auditLogService.logAdminAction({
      adminId: adminUserId,
      module: AuditModule.OTHER,
      action: 'created',
      entityType: 'banner',
      entityId: saved.id,
      entityName: saved.title,
    });
    return saved;
  }

  async updateBanner(id: string, updateData: Record<string, unknown>, adminId: string) {
    const banner = await this.bannerRepository.findOne({ where: { id } });

    if (!banner) {
      throw new NotFoundException('Banner not found');
    }

    Object.assign(banner, updateData);
    const saved = await this.bannerRepository.save(banner);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'updated',
      entityType: 'banner',
      entityId: id,
      entityName: saved.title,
    });
    return saved;
  }

  async deleteBanner(id: string, adminId: string) {
    const banner = await this.bannerRepository.findOne({ where: { id } });
    if (!banner) throw new NotFoundException('Banner not found');
    const title = banner.title;
    const result = await this.bannerRepository.delete(id);
    if (result.affected === 0) throw new NotFoundException('Banner not found');
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'deleted',
      entityType: 'banner',
      entityId: id,
      entityName: title,
    });
  }

  async incrementBannerClicks(id: string) {
    const banner = await this.bannerRepository.findOne({ where: { id } });
    if (!banner) {
      throw new NotFoundException('Banner not found');
    }
    banner.clickCount += 1;
    return this.bannerRepository.save(banner);
  }

  async incrementBannerImpressions(id: string) {
    const banner = await this.bannerRepository.findOne({ where: { id } });
    if (!banner) {
      throw new NotFoundException('Banner not found');
    }
    banner.impressionCount += 1;
    return this.bannerRepository.save(banner);
  }

  async getActiveBannersByPosition(position: string) {
    const now = new Date();

    return this.bannerRepository
      .createQueryBuilder('banner')
      .where('banner.position = :position', { position })
      .andWhere('banner.status = :status', { status: BannerStatus.ACTIVE })
      .andWhere('(banner.startDate IS NULL OR banner.startDate <= :now)', { now })
      .andWhere('(banner.endDate IS NULL OR banner.endDate >= :now)', { now })
      .orderBy('banner.displayOrder', 'ASC')
      .getMany();
  }

  // ==================== EMAIL TEMPLATES ====================

  async getAllEmailTemplates(filters: {
    page?: number;
    limit?: number;
    type?: string;
    isActive?: boolean;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.emailTemplateRepository
      .createQueryBuilder('template')
      .leftJoinAndSelect('template.createdBy', 'createdBy');

    if (filters.type) {
      queryBuilder.andWhere('template.type = :type', { type: filters.type });
    }

    if (filters.isActive !== undefined) {
      queryBuilder.andWhere('template.isActive = :isActive', { isActive: filters.isActive });
    }

    queryBuilder.orderBy('template.usageCount', 'DESC').skip(skip).take(limit);

    const [templates, total] = await queryBuilder.getManyAndCount();

    return {
      data: templates,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getEmailTemplateById(id: string) {
    const template = await this.emailTemplateRepository.findOne({
      where: { id },
      relations: ['createdBy'],
    });

    if (!template) {
      throw new NotFoundException('Email template not found');
    }

    return template;
  }

  async createEmailTemplate(
    adminUserId: string,
    templateData: {
      name: string;
      slug: string;
      type: string;
      subject: string;
      htmlBody: string;
      textBody?: string;
      description?: string;
      variables?: string[];
      fromName?: string;
      fromEmail?: string;
      replyTo?: string;
      isActive?: boolean;
      isDefault?: boolean;
    },
  ) {
    // Check if slug already exists
    const existing = await this.emailTemplateRepository.findOne({
      where: { slug: templateData.slug },
    });

    if (existing) {
      throw new BadRequestException('Slug already exists');
    }

    const template = this.emailTemplateRepository.create({
      name: templateData.name,
      slug: templateData.slug,
      type: templateData.type as EmailTemplateType,
      subject: templateData.subject,
      htmlBody: templateData.htmlBody,
      textBody: templateData.textBody,
      description: templateData.description,
      variables: templateData.variables,
      fromName: templateData.fromName,
      fromEmail: templateData.fromEmail,
      replyTo: templateData.replyTo,
      isActive: templateData.isActive,
      isDefault: templateData.isDefault,
      createdById: adminUserId,
    });

    const saved = await this.emailTemplateRepository.save(template);
    await this.auditLogService.logAdminAction({
      adminId: adminUserId,
      module: AuditModule.OTHER,
      action: 'created',
      entityType: 'email_template',
      entityId: saved.id,
      entityName: saved.name,
    });
    return saved;
  }

  async updateEmailTemplate(id: string, updateData: Record<string, unknown>, adminId: string) {
    const template = await this.emailTemplateRepository.findOne({ where: { id } });

    if (!template) {
      throw new NotFoundException('Email template not found');
    }

    Object.assign(template, updateData);
    const saved = await this.emailTemplateRepository.save(template);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'updated',
      entityType: 'email_template',
      entityId: id,
      entityName: saved.name,
    });
    return saved;
  }

  async deleteEmailTemplate(id: string, adminId: string) {
    const template = await this.emailTemplateRepository.findOne({ where: { id } });
    if (!template) throw new NotFoundException('Email template not found');
    const name = template.name;
    const result = await this.emailTemplateRepository.delete(id);
    if (result.affected === 0) throw new NotFoundException('Email template not found');
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'deleted',
      entityType: 'email_template',
      entityId: id,
      entityName: name,
    });
  }

  async incrementEmailTemplateUsage(id: string) {
    const template = await this.emailTemplateRepository.findOne({ where: { id } });
    if (!template) {
      throw new NotFoundException('Email template not found');
    }
    template.usageCount += 1;
    template.lastUsedAt = new Date();
    return this.emailTemplateRepository.save(template);
  }

  // ==================== SMS TEMPLATES ====================

  async getAllSmsTemplates(filters: {
    page?: number;
    limit?: number;
    type?: string;
    isActive?: boolean;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.smsTemplateRepository
      .createQueryBuilder('template')
      .leftJoinAndSelect('template.createdBy', 'createdBy');

    if (filters.type) {
      queryBuilder.andWhere('template.type = :type', { type: filters.type });
    }

    if (filters.isActive !== undefined) {
      queryBuilder.andWhere('template.isActive = :isActive', { isActive: filters.isActive });
    }

    queryBuilder.orderBy('template.usageCount', 'DESC').skip(skip).take(limit);

    const [templates, total] = await queryBuilder.getManyAndCount();

    return {
      data: templates,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getSmsTemplateById(id: string) {
    const template = await this.smsTemplateRepository.findOne({
      where: { id },
      relations: ['createdBy'],
    });

    if (!template) {
      throw new NotFoundException('SMS template not found');
    }

    return template;
  }

  async createSmsTemplate(
    adminUserId: string,
    templateData: {
      name: string;
      slug: string;
      type: string;
      content: string;
      description?: string;
      variables?: string[];
      maxLength?: number;
      isActive?: boolean;
      isDefault?: boolean;
    },
  ) {
    // Check if slug already exists
    const existing = await this.smsTemplateRepository.findOne({
      where: { slug: templateData.slug },
    });

    if (existing) {
      throw new BadRequestException('Slug already exists');
    }

    const template = this.smsTemplateRepository.create({
      name: templateData.name,
      slug: templateData.slug,
      type: templateData.type as SmsTemplateType,
      content: templateData.content,
      description: templateData.description,
      variables: templateData.variables,
      maxLength: templateData.maxLength,
      isActive: templateData.isActive,
      isDefault: templateData.isDefault,
      createdById: adminUserId,
    });

    const saved = await this.smsTemplateRepository.save(template);
    await this.auditLogService.logAdminAction({
      adminId: adminUserId,
      module: AuditModule.OTHER,
      action: 'created',
      entityType: 'sms_template',
      entityId: saved.id,
      entityName: saved.name,
    });
    return saved;
  }

  async updateSmsTemplate(id: string, updateData: Record<string, unknown>, adminId: string) {
    const template = await this.smsTemplateRepository.findOne({ where: { id } });

    if (!template) {
      throw new NotFoundException('SMS template not found');
    }

    Object.assign(template, updateData);
    const saved = await this.smsTemplateRepository.save(template);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'updated',
      entityType: 'sms_template',
      entityId: id,
      entityName: saved.name,
    });
    return saved;
  }

  async deleteSmsTemplate(id: string, adminId: string) {
    const template = await this.smsTemplateRepository.findOne({ where: { id } });
    if (!template) throw new NotFoundException('SMS template not found');
    const name = template.name;
    const result = await this.smsTemplateRepository.delete(id);
    if (result.affected === 0) throw new NotFoundException('SMS template not found');
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.OTHER,
      action: 'deleted',
      entityType: 'sms_template',
      entityId: id,
      entityName: name,
    });
  }

  async incrementSmsTemplateUsage(id: string) {
    const template = await this.smsTemplateRepository.findOne({ where: { id } });
    if (!template) {
      throw new NotFoundException('SMS template not found');
    }
    template.usageCount += 1;
    template.lastUsedAt = new Date();
    return this.smsTemplateRepository.save(template);
  }

  // ==================== STATISTICS ====================

  async getCmsStatistics() {
    const totalPages = await this.cmsPageRepository.count();
    const publishedPages = await this.cmsPageRepository.count({
      where: { status: PageStatus.PUBLISHED },
    });
    const draftPages = await this.cmsPageRepository.count({
      where: { status: PageStatus.DRAFT },
    });
    const totalBanners = await this.bannerRepository.count();
    const activeBanners = await this.bannerRepository.count({
      where: { status: BannerStatus.ACTIVE },
    });
    const totalEmailTemplates = await this.emailTemplateRepository.count();
    const totalSmsTemplates = await this.smsTemplateRepository.count();

    return {
      pages: {
        total: totalPages,
        published: publishedPages,
        draft: draftPages,
      },
      banners: {
        total: totalBanners,
        active: activeBanners,
      },
      templates: {
        email: totalEmailTemplates,
        sms: totalSmsTemplates,
      },
    };
  }
}
