import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AdminSetting, AuditModule } from '@apartments/database';
import { Repository } from 'typeorm';
import { UpdateSettingsDto } from '../dto/update-settings.dto';
import { AuditLogService } from '../../audit/audit-log.service';

const defaultSettings = (): UpdateSettingsDto => ({
  general: {
    siteName: 'Apartments Admin',
    defaultLanguage: 'az',
    timezone: 'Asia/Baku',
    currency: 'AZN',
    supportEmail: '',
    supportPhone: '',
    officeAddress: '',
    maintenanceMode: false,
    allowRegistrations: true,
  },
  business: {
    trialEnabled: true,
    trialDurationDays: 10,
    trialAgencyListingQuota: 15,
    trialComplexListingQuota: 20,
  },
  branding: {
    logo: [],
    favicon: [],
    loginBackground: [],
    brandPrimary: '#1d4ed8',
    brandAccent: '#f97316',
  },
  notifications: {
    emailEnabled: true,
    smsEnabled: false,
    pushEnabled: true,
    senderName: '',
    replyTo: '',
  },
  security: {
    enforce2fa: false,
    sessionTimeout: '30',
    passwordMinLength: '8',
    allowedIps: '',
  },
});

@Injectable()
export class SettingsAdminService {
  constructor(
    @InjectRepository(AdminSetting)
    private readonly settingsRepository: Repository<AdminSetting>,
    private readonly auditLogService: AuditLogService,
  ) {}

  async getSettings(): Promise<AdminSetting> {
    const existing = await this.settingsRepository.findOne({ where: {} });
    if (existing) {
      return existing;
    }
    const created = this.settingsRepository.create(defaultSettings());
    return this.settingsRepository.save(created);
  }

  async updateSettings(payload: UpdateSettingsDto, adminId: string): Promise<AdminSetting> {
    const existing = await this.settingsRepository.findOne({ where: {} });
    if (!existing) {
      const created = this.settingsRepository.create(payload);
      const saved = await this.settingsRepository.save(created);
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.SYSTEM,
        action: 'created',
        entityType: 'settings',
        entityId: saved.id,
        entityName: 'Site settings',
      });
      return saved;
    }
    const merged = this.settingsRepository.merge(existing, {
      ...payload,
      business: payload.business ?? (existing as { business?: unknown }).business,
    });
    const saved = await this.settingsRepository.save(merged);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.SYSTEM,
      action: 'updated',
      entityType: 'settings',
      entityId: existing.id,
      entityName: 'Site settings',
    });
    return saved;
  }
}
