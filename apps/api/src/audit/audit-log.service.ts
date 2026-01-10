import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Request } from 'express';
import {
  AuditLog,
  AuditModule as AuditModuleEnum,
  AuditAction,
  ActorType,
  Customer,
  AdminUser,
} from '@apartments/database';

export interface CreateAuditLogDto {
  module: AuditModuleEnum;
  actorType: ActorType;
  actorId: string;
  actorName?: string;
  actorEmail?: string;
  action: AuditAction;
  actionDescription?: string;
  entityType: string;
  entityId: string;
  entityName?: string;
  changes?: {
    before?: Record<string, any>;
    after?: Record<string, any>;
    fields?: string[];
  };
  metadata?: Record<string, any>;
  success?: boolean;
  errorMessage?: string;
  request?: Request;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(AdminUser)
    private adminUserRepository: Repository<AdminUser>,
  ) {}

  /**
   * Fetch user name and email from database if not provided
   */
  private async fetchActorInfo(
    actorType: ActorType,
    actorId: string,
  ): Promise<{ name?: string; email?: string }> {
    try {
      if (actorType === ActorType.CUSTOMER) {
        const customer = await this.customerRepository.findOne({ where: { id: actorId } });
        if (customer) {
          const firstName = customer.profileData?.firstName;
          const lastName = customer.profileData?.lastName;
          const name =
            firstName && lastName ? `${firstName} ${lastName}` : firstName || customer.mobileNumber;
          return {
            name,
            email: customer.profileData?.email,
          };
        }
      } else if (actorType === ActorType.ADMIN) {
        const adminUser = await this.adminUserRepository.findOne({ where: { id: actorId } });
        if (adminUser) {
          const firstName = adminUser.profileData?.firstName;
          const lastName = adminUser.profileData?.lastName;
          const name =
            firstName && lastName
              ? `${firstName} ${lastName}`
              : firstName || adminUser.mobileNumber;
          return {
            name,
            email: adminUser.profileData?.email,
          };
        }
      }
    } catch (error) {
      this.logger.warn(`Failed to fetch actor info for ${actorType} ${actorId}:`, error);
    }
    return {};
  }

  /**
   * Create an audit log entry
   */
  async log(dto: CreateAuditLogDto): Promise<AuditLog> {
    try {
      // Fetch actor name and email if not provided
      let actorName = dto.actorName;
      let actorEmail = dto.actorEmail;

      if (
        !actorName &&
        dto.actorId &&
        dto.actorType !== ActorType.SYSTEM &&
        dto.actorType !== ActorType.API
      ) {
        const actorInfo = await this.fetchActorInfo(dto.actorType, dto.actorId);
        actorName = actorName || actorInfo.name;
        actorEmail = actorEmail || actorInfo.email;
      }

      // Extract request context if provided
      const ipAddress = dto.request ? this.extractIpAddress(dto.request) : undefined;
      const userAgent = dto.request?.get('user-agent');
      const requestId = dto.request?.headers['x-request-id'] as string;
      const sessionId = (dto.request as any)?.session?.id || (dto.request as any)?.sessionID;

      const auditLog = this.auditLogRepository.create({
        module: dto.module,
        actorType: dto.actorType,
        actorId: dto.actorId,
        actorName: actorName || dto.actorId, // Fallback to ID if name not available
        actorEmail: actorEmail,
        action: dto.action,
        actionDescription: dto.actionDescription || this.generateActionDescription(dto, actorName),
        entityType: dto.entityType,
        entityId: dto.entityId,
        entityName: dto.entityName,
        changes: dto.changes,
        metadata: dto.metadata,
        ipAddress,
        userAgent,
        requestId,
        sessionId,
        success: dto.success !== false,
        errorMessage: dto.errorMessage,
      });

      const saved = await this.auditLogRepository.save(auditLog);
      this.logger.debug(
        `✅ Audit log saved: ${dto.action} on ${dto.entityType} ${dto.entityId} by ${dto.actorId}`,
      );
      return saved;
    } catch (error) {
      this.logger.error('❌ Failed to save audit log:', {
        module: dto.module,
        action: dto.action,
        entityType: dto.entityType,
        entityId: dto.entityId,
        error: error instanceof Error ? error.message : String(error),
      });
      // Don't throw - audit logging should not break the main flow
      throw error;
    }
  }

  /**
   * Log a creation action
   */
  async logCreate(
    module: AuditModuleEnum,
    actorType: ActorType,
    actorId: string,
    entityType: string,
    entityId: string,
    entityData: Record<string, any>,
    options?: {
      actorName?: string;
      actorEmail?: string;
      entityName?: string;
      metadata?: Record<string, any>;
      request?: Request;
    },
  ): Promise<AuditLog> {
    return this.log({
      module,
      actorType,
      actorId,
      actorName: options?.actorName,
      actorEmail: options?.actorEmail,
      action: AuditAction.CREATED,
      entityType,
      entityId,
      entityName: options?.entityName,
      changes: {
        after: entityData,
        fields: Object.keys(entityData),
      },
      metadata: options?.metadata,
      request: options?.request,
    });
  }

  /**
   * Log an update action with before/after values
   */
  async logUpdate(
    module: AuditModuleEnum,
    actorType: ActorType,
    actorId: string,
    entityType: string,
    entityId: string,
    before: Record<string, any>,
    after: Record<string, any>,
    options?: {
      actorName?: string;
      actorEmail?: string;
      entityName?: string;
      metadata?: Record<string, any>;
      request?: Request;
    },
  ): Promise<AuditLog> {
    // Calculate changed fields
    const changedFields = this.getChangedFields(before, after);

    return this.log({
      module,
      actorType,
      actorId,
      actorName: options?.actorName,
      actorEmail: options?.actorEmail,
      action: AuditAction.UPDATED,
      entityType,
      entityId,
      entityName: options?.entityName,
      changes: {
        before: this.sanitizeForLog(before, changedFields),
        after: this.sanitizeForLog(after, changedFields),
        fields: changedFields,
      },
      metadata: options?.metadata,
      request: options?.request,
    });
  }

  /**
   * Log a deletion action
   */
  async logDelete(
    module: AuditModuleEnum,
    actorType: ActorType,
    actorId: string,
    entityType: string,
    entityId: string,
    entityData: Record<string, any>,
    options?: {
      actorName?: string;
      actorEmail?: string;
      entityName?: string;
      metadata?: Record<string, any>;
      request?: Request;
    },
  ): Promise<AuditLog> {
    return this.log({
      module,
      actorType,
      actorId,
      actorName: options?.actorName,
      actorEmail: options?.actorEmail,
      action: AuditAction.DELETED,
      entityType,
      entityId,
      entityName: options?.entityName,
      changes: {
        before: entityData,
        fields: Object.keys(entityData),
      },
      metadata: options?.metadata,
      request: options?.request,
    });
  }

  /**
   * Log a listing approval
   */
  async logListingApproval(
    actorId: string,
    listingId: string,
    listingTitle: string,
    options?: {
      actorName?: string;
      actorEmail?: string;
      metadata?: Record<string, any>;
      request?: Request;
    },
  ): Promise<AuditLog> {
    return this.log({
      module: AuditModuleEnum.LISTINGS,
      actorType: ActorType.ADMIN,
      actorId,
      actorName: options?.actorName,
      actorEmail: options?.actorEmail,
      action: AuditAction.APPROVED,
      entityType: 'listing',
      entityId: listingId,
      entityName: listingTitle,
      metadata: options?.metadata,
      request: options?.request,
    });
  }

  /**
   * Log a listing rejection
   */
  async logListingRejection(
    actorId: string,
    listingId: string,
    listingTitle: string,
    reason: string,
    options?: {
      actorName?: string;
      actorEmail?: string;
      metadata?: Record<string, any>;
      request?: Request;
    },
  ): Promise<AuditLog> {
    return this.log({
      module: AuditModuleEnum.LISTINGS,
      actorType: ActorType.ADMIN,
      actorId,
      actorName: options?.actorName,
      actorEmail: options?.actorEmail,
      action: AuditAction.REJECTED,
      entityType: 'listing',
      entityId: listingId,
      entityName: listingTitle,
      metadata: {
        reason,
        ...options?.metadata,
      },
      request: options?.request,
    });
  }

  /**
   * Get audit logs with filters
   */
  async getLogs(filters: {
    module?: AuditModuleEnum;
    actorType?: ActorType;
    actorId?: string;
    action?: AuditAction;
    entityType?: string;
    entityId?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }): Promise<{ logs: AuditLog[]; total: number }> {
    const queryBuilder = this.auditLogRepository.createQueryBuilder('log');

    if (filters.module) {
      queryBuilder.andWhere('log.module = :module', { module: filters.module });
    }

    if (filters.actorType) {
      queryBuilder.andWhere('log.actorType = :actorType', { actorType: filters.actorType });
    }

    if (filters.actorId) {
      queryBuilder.andWhere('log.actorId = :actorId', { actorId: filters.actorId });
    }

    if (filters.action) {
      queryBuilder.andWhere('log.action = :action', { action: filters.action });
    }

    if (filters.entityType) {
      queryBuilder.andWhere('log.entityType = :entityType', { entityType: filters.entityType });
    }

    if (filters.entityId) {
      queryBuilder.andWhere('log.entityId = :entityId', { entityId: filters.entityId });
    }

    if (filters.startDate) {
      queryBuilder.andWhere('log.createdAt >= :startDate', { startDate: filters.startDate });
    }

    if (filters.endDate) {
      queryBuilder.andWhere('log.createdAt <= :endDate', { endDate: filters.endDate });
    }

    queryBuilder.orderBy('log.createdAt', 'DESC');

    const total = await queryBuilder.getCount();

    if (filters.limit) {
      queryBuilder.limit(filters.limit);
    }
    if (filters.offset) {
      queryBuilder.offset(filters.offset);
    }

    const logs = await queryBuilder.getMany();

    return { logs, total };
  }

  /**
   * Extract IP address from request (handles proxies)
   */
  private extractIpAddress(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded;
      return ips.split(',')[0].trim();
    }
    return req.ip || req.socket.remoteAddress || 'unknown';
  }

  /**
   * Generate human-readable action description
   * Format: "What created, when and by whom"
   */
  private generateActionDescription(dto: CreateAuditLogDto, actorName?: string): string {
    const actor = actorName || dto.actorName || dto.actorId;
    const entity = dto.entityName || `${dto.entityType} ${dto.entityId}`;
    const moduleName = this.getModuleDisplayName(dto.module);

    switch (dto.action) {
      case AuditAction.CREATED:
        return `${moduleName}: ${entity} created by ${actor}`;
      case AuditAction.UPDATED:
      case AuditAction.EDITED:
        return `${moduleName}: ${entity} edited by ${actor}`;
      case AuditAction.DELETED:
        return `${moduleName}: ${entity} deleted by ${actor}`;
      case AuditAction.APPROVED:
        return `${moduleName}: ${entity} approved by ${actor}`;
      case AuditAction.REJECTED:
        return `${moduleName}: ${entity} rejected by ${actor}`;
      case AuditAction.PUBLISHED:
        return `${moduleName}: ${entity} published by ${actor}`;
      case AuditAction.EXPIRED:
        return `${moduleName}: ${entity} expired`;
      case AuditAction.RENEWED:
        return `${moduleName}: ${entity} renewed by ${actor}`;
      default:
        return `${moduleName}: ${entity} - ${dto.action} by ${actor}`;
    }
  }

  /**
   * Get display name for module
   * These names match the actual module names in the admin panel
   */
  private getModuleDisplayName(module: AuditModuleEnum): string {
    const moduleNames: Record<AuditModuleEnum, string> = {
      [AuditModuleEnum.LISTINGS]: 'Elanlar',
      [AuditModuleEnum.USERS]: 'İstifadəçilər',
      [AuditModuleEnum.AGENCIES]: 'Agentliklər',
      [AuditModuleEnum.ADMIN_USERS]: 'Admin İstifadəçiləri',
      [AuditModuleEnum.ROLES]: 'Rollar & İcazələr',
      [AuditModuleEnum.PERMISSIONS]: 'Rollar & İcazələr',
      [AuditModuleEnum.TRANSACTIONS]: 'Tranzaksiyalar',
      [AuditModuleEnum.PROMOTIONS]: 'Promosiyalar',
      [AuditModuleEnum.LOCATIONS]: 'Yerlər',
      [AuditModuleEnum.RESIDENTIAL_COMPLEXES]: 'Yaşayış kompleksləri',
      [AuditModuleEnum.SUPPORT_TICKETS]: 'Dəstək biletləri',
      [AuditModuleEnum.SYSTEM]: 'Sistem',
      [AuditModuleEnum.OTHER]: 'Digər',
    };
    return moduleNames[module] || module;
  }

  /**
   * Get list of changed fields between before and after
   */
  private getChangedFields(before: Record<string, any>, after: Record<string, any>): string[] {
    const changed: string[] = [];
    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

    for (const key of allKeys) {
      const beforeValue = before[key];
      const afterValue = after[key];

      // Deep comparison for objects/arrays
      if (JSON.stringify(beforeValue) !== JSON.stringify(afterValue)) {
        changed.push(key);
      }
    }

    return changed;
  }

  /**
   * Sanitize data for logging (remove sensitive fields, limit size)
   */
  private sanitizeForLog(data: Record<string, any>, fields?: string[]): Record<string, any> {
    const sensitiveFields = [
      'password',
      'token',
      'secret',
      'apiKey',
      'accessToken',
      'refreshToken',
    ];
    const sanitized: Record<string, any> = {};

    const keysToProcess = fields || Object.keys(data);

    for (const key of keysToProcess) {
      if (sensitiveFields.some((sensitive) => key.toLowerCase().includes(sensitive))) {
        sanitized[key] = '[REDACTED]';
      } else {
        const value = data[key];
        // Limit string length
        if (typeof value === 'string' && value.length > 1000) {
          sanitized[key] = value.substring(0, 1000) + '... [TRUNCATED]';
        } else {
          sanitized[key] = value;
        }
      }
    }

    return sanitized;
  }
}

