import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Request } from 'express';

import { getErrorMessage } from '../common/types/errors.types';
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
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
    fields?: string[];
  };
  metadata?: Record<string, unknown>;
  success?: boolean;
  errorMessage?: string;
  request?: Request;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);
  private metadataColumnExists: boolean | undefined = undefined; // Cache metadata column existence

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
      const sessionId =
        (dto.request as Request & { session?: { id?: string }; sessionID?: string })?.session?.id ||
        (dto.request as Request & { sessionID?: string })?.sessionID;

      // Check if metadata column exists before including it (cache the result)
      // We check once and cache it to avoid repeated queries
      if (this.metadataColumnExists === undefined) {
        try {
          const result = await this.auditLogRepository.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'audit_logs' 
            AND column_name = 'metadata'
            LIMIT 1
          `);
          this.metadataColumnExists = Array.isArray(result) && result.length > 0;
        } catch (error) {
          // Column doesn't exist or query failed
          this.metadataColumnExists = false;
          this.logger.warn('Metadata column check failed, assuming it does not exist:', error);
        }
      }

      const auditLogData: Record<string, unknown> = {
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
        ipAddress,
        userAgent,
        requestId,
        sessionId,
        success: dto.success !== false,
        errorMessage: dto.errorMessage,
      };

      // Only include metadata if column exists - explicitly exclude it if column doesn't exist
      if (this.metadataColumnExists && dto.metadata) {
        auditLogData.metadata = dto.metadata;
      } else if (dto.metadata) {
        // Column doesn't exist but metadata was provided - log a warning
        this.logger.warn(
          `Metadata provided but column doesn't exist. Skipping metadata for ${dto.entityType} ${dto.entityId}`,
        );
      }

      // Create audit log without metadata if column doesn't exist
      const auditLog = this.auditLogRepository.create(auditLogData);

      // Explicitly remove metadata from the entity if column doesn't exist
      if (
        !this.metadataColumnExists &&
        (auditLog as AuditLog & { metadata?: unknown }).metadata !== undefined
      ) {
        delete (auditLog as AuditLog & { metadata?: unknown }).metadata;
      }

      // Save audit log - use raw query if metadata column doesn't exist to avoid TypeORM issues
      let saved: AuditLog;
      if (!this.metadataColumnExists) {
        // Use raw query to insert without metadata column
        // Filter out undefined values and metadata
        const columns = Object.keys(auditLogData).filter(
          (key) => key !== 'metadata' && auditLogData[key] !== undefined,
        );
        const values: unknown[] = [];
        const placeholders: string[] = [];
        const columnNames: string[] = [];

        columns.forEach((col, index) => {
          const value = auditLogData[col];
          columnNames.push(`"${col}"`);

          // Handle different data types for PostgreSQL
          if (value === null) {
            placeholders.push('NULL');
          } else if (typeof value === 'object' && value !== null) {
            // JSONB fields (changes) need to be stringified
            placeholders.push(`$${index + 1}::jsonb`);
            values.push(JSON.stringify(value));
          } else if (value instanceof Date) {
            placeholders.push(`$${index + 1}::timestamptz`);
            values.push(value);
          } else {
            placeholders.push(`$${index + 1}`);
            values.push(value);
          }
        });

        const query = `
          INSERT INTO audit_logs (${columnNames.join(', ')})
          VALUES (${placeholders.join(', ')})
          RETURNING *
        `;

        try {
          const result = await this.auditLogRepository.query(query, values);
          const savedResult = Array.isArray(result) && result.length > 0 ? result[0] : result;
          saved = savedResult as AuditLog;
        } catch (queryError: unknown) {
          this.logger.error(
            'Raw query failed, falling back to TypeORM save without metadata:',
            queryError,
          );
          // Fallback: try TypeORM save but explicitly exclude metadata
          const auditLogWithoutMetadata = { ...auditLog };
          delete (auditLogWithoutMetadata as AuditLog & { metadata?: unknown }).metadata;
          const saveResult = await this.auditLogRepository.save(auditLogWithoutMetadata);
          saved = Array.isArray(saveResult) ? saveResult[0] : saveResult;
        }
      } else {
        const saveResult = await this.auditLogRepository.save(auditLog);
        saved = Array.isArray(saveResult) ? saveResult[0] : saveResult;
      }
      this.logger.debug(
        `✅ Audit log saved: ${dto.action} on ${dto.entityType} ${dto.entityId} by ${dto.actorId}`,
      );
      // TypeORM save can return array or single entity, ensure we return single
      return Array.isArray(saved) ? saved[0] : saved;
    } catch (error) {
      this.logger.error('❌ Failed to save audit log:', {
        module: dto.module,
        action: dto.action,
        entityType: dto.entityType,
        entityId: dto.entityId,
        error: error instanceof Error ? getErrorMessage(error) : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      // Don't throw - audit logging should not break the main flow
      // Return a minimal audit log object to satisfy the return type
      // This allows the main operation to continue even if audit logging fails
      const minimalLog = this.auditLogRepository.create({
        module: dto.module,
        actorType: dto.actorType,
        actorId: dto.actorId,
        action: dto.action,
        entityType: dto.entityType,
        entityId: dto.entityId,
        success: false,
        errorMessage: error instanceof Error ? getErrorMessage(error) : String(error),
      });
      // Try to save without metadata and other optional fields
      try {
        return await this.auditLogRepository.save(minimalLog);
      } catch (saveError) {
        // If save still fails, log and return the created object (won't be persisted)
        this.logger.warn('Could not save minimal audit log, returning unpersisted object');
        return minimalLog as AuditLog;
      }
    }
  }

  /**
   * Log admin action using raw INSERT - guaranteed to work across schema versions.
   * Use for modules that don't have audit logging yet (locations, taxonomy, settings, etc.)
   */
  async logAdminAction(params: {
    adminId: string;
    module: AuditModuleEnum;
    action: 'created' | 'updated' | 'deleted' | 'rejected' | 'approved';
    entityType: string;
    entityId: string;
    entityName?: string;
    actionDescription?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const {
      adminId,
      module,
      action,
      entityType,
      entityId,
      entityName,
      actionDescription,
      metadata,
    } = params;
    const desc = actionDescription || `${action} ${entityType}: ${entityName || entityId}`;
    const name = entityName || entityId;
    const metaJson = metadata ? JSON.stringify(metadata) : '{}';
    try {
      const hasNewSchema = await this.auditLogRepository.query(
        `SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name = 'module' LIMIT 1`,
      );
      const moduleVal = `${module}`;
      if (hasNewSchema.length > 0) {
        try {
          await this.auditLogRepository.query(
            `INSERT INTO audit_logs (module, actor_type, actor_id, action, entity_type, entity_id, entity_name, action_description, metadata)
             VALUES ($1::audit_module_enum, 'admin'::actor_type_enum, $2, $3::audit_action_enum, $4, $5, $6, $7, $8::jsonb)`,
            [moduleVal, adminId, action, entityType, entityId, name, desc, metaJson],
          );
        } catch {
          await this.auditLogRepository.query(
            `INSERT INTO audit_logs (module, actor_type, actor_id, action, entity_type, entity_id, entity_name, action_description)
             VALUES ($1::audit_module_enum, 'admin'::actor_type_enum, $2, $3::audit_action_enum, $4, $5, $6, $7)`,
            [moduleVal, adminId, action, entityType, entityId, name, desc],
          );
        }
      } else {
        const tsRes = await this.auditLogRepository.query(
          `SELECT column_name FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name IN ('created_at', 'timestamp') LIMIT 1`,
        );
        const tsCol = tsRes[0]?.column_name || 'timestamp';
        await this.auditLogRepository.query(
          `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload, ${tsCol}) VALUES ($1, $2, $3, $4, $5::jsonb, NOW())`,
          [adminId, `${module}.${entityType}.${action}`, entityType, entityId, metaJson],
        );
      }
    } catch (err) {
      this.logger.warn(`Failed to log admin action: ${getErrorMessage(err)}`);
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
    entityData: Record<string, unknown>,
    options?: {
      actorName?: string;
      actorEmail?: string;
      entityName?: string;
      metadata?: Record<string, unknown>;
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
    before: Record<string, unknown>,
    after: Record<string, unknown>,
    options?: {
      actorName?: string;
      actorEmail?: string;
      entityName?: string;
      metadata?: Record<string, unknown>;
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
    entityData: Record<string, unknown>,
    options?: {
      actorName?: string;
      actorEmail?: string;
      entityName?: string;
      metadata?: Record<string, unknown>;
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
      metadata?: Record<string, unknown>;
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
      metadata?: Record<string, unknown>;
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
    try {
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
    } catch (err: unknown) {
      this.logger.warn(
        `getLogs failed: ${getErrorMessage(err) || err}`,
        err instanceof Error ? err.stack : undefined,
      );
      return { logs: [], total: 0 };
    }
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
  private getChangedFields(
    before: Record<string, unknown>,
    after: Record<string, unknown>,
  ): string[] {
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
  private sanitizeForLog(
    data: Record<string, unknown>,
    fields?: string[],
  ): Record<string, unknown> {
    const sensitiveFields = [
      'password',
      'token',
      'secret',
      'apiKey',
      'accessToken',
      'refreshToken',
    ];
    const sanitized: Record<string, unknown> = {};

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
