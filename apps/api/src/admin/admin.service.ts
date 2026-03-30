import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between, SelectQueryBuilder } from 'typeorm';
import {
  Listing,
  AuditLog,
  Admin,
  Role,
  Permission,
  Customer,
  AdminUser,
  ListingValidationEntity,
  TransactionEntity,
  UserActivityLog,
  Promotion,
  Refund,
  Agency,
  Media,
  BusinessApplication,
  NewsletterSubscriber,
  ResidentialComplex,
  SupportTicket,
  City,
  District,
  UserPackage,
} from '@apartments/database';
import {
  ListingStatus,
  PermissionKey,
  ProfileData,
  PaginatedResponse,
  TransactionStatus,
  ValidationSeverity,
  PromotionStatus,
} from '@apartments/shared';
import {
  BusinessApplicationStatus,
  TicketStatus,
  UserPackageStatus,
  AuditModule,
  AuditAction,
  ActorType,
} from '@apartments/database';
import * as bcrypt from 'bcrypt';
import { ListingExpirationService } from '../listings/services/listing-expiration.service';
import { ListingsService } from '../listings/listings.service';
import { ListingsCacheService } from '../listings/services/listings-cache.service';
import { NotificationService } from '../notifications/notification.service';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { NotificationGateway } from '../notifications/notification.gateway';
import { SupportTicketsAdminService } from './services/support-tickets-admin.service';
import { TrialsAdminService } from './services/trials-admin.service';
import { AuditLogService } from '../audit/audit-log.service';
import { apiServerOrigin } from '../config/public-urls';
import { getErrorMessage } from '../common/types/errors.types';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @Inject(forwardRef(() => ListingsService))
    private readonly listingsService: ListingsService,
    @InjectRepository(AuditLog)
    private auditLogsRepository: Repository<AuditLog>,
    @InjectRepository(Admin)
    private adminsRepository: Repository<Admin>,
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
    @InjectRepository(Permission)
    private permissionsRepository: Repository<Permission>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(AdminUser)
    private adminUsersRepository: Repository<AdminUser>,
    @InjectRepository(ListingValidationEntity)
    private validationRepository: Repository<ListingValidationEntity>,
    @InjectRepository(TransactionEntity)
    private transactionRepository: Repository<TransactionEntity>,
    @InjectRepository(UserActivityLog)
    private userActivityLogRepository: Repository<UserActivityLog>,
    @InjectRepository(Promotion)
    private promotionRepository: Repository<Promotion>,
    @InjectRepository(Refund)
    private refundRepository: Repository<Refund>,
    @InjectRepository(Agency)
    private agenciesRepository: Repository<Agency>,
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(BusinessApplication)
    private businessApplicationRepository: Repository<BusinessApplication>,
    @InjectRepository(NewsletterSubscriber)
    private newsletterSubscriberRepository: Repository<NewsletterSubscriber>,
    @InjectRepository(ResidentialComplex)
    private residentialComplexRepository: Repository<ResidentialComplex>,
    @InjectRepository(SupportTicket)
    private supportTicketRepository: Repository<SupportTicket>,
    @InjectRepository(City)
    private cityRepository: Repository<City>,
    @InjectRepository(District)
    private districtRepository: Repository<District>,
    @InjectRepository(UserPackage)
    private userPackageRepository: Repository<UserPackage>,
    private readonly supportTicketsAdminService: SupportTicketsAdminService,
    private readonly trialsAdminService: TrialsAdminService,
    private readonly auditLogService: AuditLogService,
    private readonly listingsCacheService: ListingsCacheService,
    private readonly listingExpirationService: ListingExpirationService,
    private readonly notificationService: NotificationService,
    private readonly adminNotificationService: AdminNotificationService,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async approveListing(listingId: string, adminId: string, comment?: string): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({ where: { id: listingId } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    const previousStatus = listing.status;

    // bina.az flow: resolve approval (publish if paid, or set PAYMENT_PENDING and notify user)
    const updated = await this.listingsService.resolveApproval(listingId);

    console.log(`✅ [AdminService] Listing approved: ${updated.id}, status: ${updated.status}`);

    // Save validation history for admin approval
    try {
      await this.validationRepository.save({
        listingId,
        validationType: 'rule_based',
        isValid: true,
        severity: null,
        errors: [],
        warnings: [],
      });
      console.log(`✅ Validation history saved for approved listing: ${listingId}`);
    } catch (validationError: unknown) {
      console.error(
        '❌ Failed to save validation history for approval:',
        getErrorMessage(validationError),
      );
    }

    // Log audit - don't let audit logging errors prevent approval
    try {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.LISTINGS,
        action: 'approved',
        entityType: 'listing',
        entityId: listingId,
        entityName: updated.title || 'Başlıqsız elan',
        actionDescription: `Listing approved: ${updated.status}`,
        metadata: { comment, previousStatus, newStatus: updated.status },
      });
    } catch (auditError: unknown) {
      // Log the error but don't fail the approval
      console.error(
        '❌ Failed to log approval to audit log (approval still succeeded):',
        getErrorMessage(auditError),
      );
    }

    // Create admin notification for listing approval (admin panel)
    try {
      const notification = await this.adminNotificationService.notifyListingApproved(
        listingId,
        updated.title || 'Başlıqsız elan',
      );

      // Broadcast notification via WebSocket
      try {
        await this.notificationGateway.broadcastNotification(notification);
      } catch (wsError: unknown) {
        console.warn(
          `⚠️ WebSocket broadcast failed for approval notification:`,
          getErrorMessage(wsError),
        );
      }
    } catch (error: unknown) {
      console.error('❌ Error creating approval notification:', error);
      // Don't fail approval if notification fails
    }

    return updated;
  }

  async rejectListing(listingId: string, adminId: string, reason: string): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({ where: { id: listingId } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    const previousStatus = listing.status;

    listing.status = ListingStatus.REJECTED;
    listing.rejectionReason = reason; // Save rejection reason
    const updated = await this.listingsRepository.save(listing);

    // Save validation history for admin rejection
    try {
      await this.validationRepository.save({
        listingId,
        validationType: 'rule_based',
        isValid: false,
        severity: ValidationSeverity.CRITICAL,
        errors: [
          {
            field: 'manual_review',
            severity: ValidationSeverity.CRITICAL,
            message: reason,
            messageAz: reason,
          },
        ],
        warnings: [],
      });
      console.log(`✅ Validation history saved for rejected listing: ${listingId}`);
    } catch (validationError: unknown) {
      console.error(
        '❌ Failed to save validation history for rejection:',
        getErrorMessage(validationError),
      );
    }

    // Log audit with full details - don't let audit logging errors prevent rejection
    try {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.LISTINGS,
        action: 'rejected',
        entityType: 'listing',
        entityId: listingId,
        entityName: updated.title || 'Başlıqsız elan',
        actionDescription: `Listing rejected: ${reason}`,
        metadata: {
          reason,
          previousStatus,
          ownerId: listing.ownerId,
          actionType: 'manual_rejection',
        },
      });
    } catch (auditError: unknown) {
      // Log the error but don't fail the rejection
      console.error(
        '❌ Failed to log rejection to audit log (rejection still succeeded):',
        getErrorMessage(auditError),
      );
    }

    // Send notification to user (customer notification)
    try {
      await this.notificationService.sendListingRejectedNotification(updated.id, reason);
    } catch (error) {
      console.error('Error sending rejection notification to user:', error);
    }

    // Create admin notification for listing rejection
    try {
      const notification = await this.adminNotificationService.notifyListingRejected(
        listingId,
        updated.title || 'Başlıqsız elan',
        reason,
      );

      // Broadcast notification via WebSocket
      try {
        await this.notificationGateway.broadcastNotification(notification);
      } catch (wsError: unknown) {
        console.warn(
          `⚠️ WebSocket broadcast failed for rejection notification:`,
          getErrorMessage(wsError),
        );
      }
    } catch (error: unknown) {
      console.error('❌ Error creating rejection notification:', error);
      // Don't fail rejection if notification fails
    }

    return updated;
  }

  async bulkDeleteListings(listingIds: string[], adminId: string): Promise<{ deleted: number }> {
    if (!listingIds || listingIds.length === 0) {
      throw new BadRequestException('No listing IDs provided');
    }

    const listings = await this.listingsRepository.find({
      where: { id: In(listingIds) },
    });

    if (listings.length === 0) {
      throw new NotFoundException('No listings found');
    }

    // Delete listings
    await this.listingsRepository.delete({ id: In(listingIds) });

    // Invalidate public API cache so deleted listings disappear immediately
    await this.listingsCacheService.invalidate();

    // Log audit for each deleted listing - don't let audit errors prevent deletion
    for (const listing of listings) {
      try {
        await this.logAction(adminId, 'listing.bulk_deleted', 'listing', listing.id, {
          title: listing.title,
          status: listing.status,
        });
      } catch (auditError: unknown) {
        console.error(
          '❌ Failed to log bulk delete to audit log (deletion still succeeded):',
          getErrorMessage(auditError),
        );
      }
    }

    return { deleted: listings.length };
  }

  async getModerationQueue(
    status?: ListingStatus,
    page: number = 1,
    limit: number = 20,
  ): Promise<PaginatedResponse<Listing>> {
    try {
      const where: { status?: ListingStatus } = {};
      // Only filter by status if explicitly provided
      // If status is undefined (when "all" is selected), return ALL listings
      if (status) {
        where.status = status;
      }
      // No else clause - when status is undefined, where is empty, so all listings are returned

      const queryBuilder = this.listingsRepository
        .createQueryBuilder('listing')
        .leftJoinAndSelect('listing.address', 'address')
        .leftJoinAndSelect('listing.media', 'media')
        .leftJoinAndSelect('listing.owner', 'owner');

      // Only filter by status if explicitly provided
      if (status) {
        queryBuilder.andWhere('listing.status = :status', { status });
      }

      // Order by: rejected listings show most recent first, others show oldest first
      if (status === ListingStatus.REJECTED) {
        queryBuilder.orderBy('listing.createdAt', 'DESC');
      } else {
        queryBuilder.orderBy('listing.createdAt', 'ASC');
      }

      const skip = (page - 1) * limit;
      const take = Math.min(limit, 100); // Max 100 per page

      const [listings, total] = await queryBuilder.skip(skip).take(take).getManyAndCount();

      console.log(`✅ Moderation queue: Found ${total} listings with status ${status || 'ALL'}`);
      if (status === ListingStatus.REJECTED) {
        console.log(
          `   Rejected listings details:`,
          listings.map((l) => ({
            id: l.id,
            title: l.title,
            rejectionReason: l.rejectionReason,
            createdAt: l.createdAt,
          })),
        );
      }

      return {
        data: listings,
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
      };
    } catch (error: unknown) {
      console.error('Error in getModerationQueue:', error);
      console.error('Error details:', {
        message: getErrorMessage(error),
        stack: error instanceof Error ? error.stack : undefined,
        code: (error as { code?: string }).code,
        detail: (error as { detail?: string }).detail,
      });
      // Re-throw with more context
      throw new BadRequestException(`Failed to fetch moderation queue: ${getErrorMessage(error)}`);
    }
  }

  async checkPermission(userId: string, permissionKey: PermissionKey): Promise<boolean> {
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId: userId },
      relations: ['role', 'role.permissions'],
    });

    if (!admin) {
      return false;
    }

    const permission = await this.permissionsRepository.findOne({
      where: { key: permissionKey },
    });

    if (!permission) {
      return false;
    }

    return admin.role.permissions?.some((p) => p.id === permission.id) || false;
  }

  async logAction(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    payload?: Record<string, unknown>,
  ): Promise<AuditLog | null> {
    try {
      console.log(`[logAction] Starting audit log creation:`, {
        actorId,
        action,
        entityType,
        entityId,
        hasPayload: !!payload,
      });

      // Check if new columns exist (migration has been run)
      const columnCheck = await this.auditLogsRepository.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'audit_logs' 
        AND column_name = 'module'
      `);

      const hasNewColumns = columnCheck.length > 0;
      console.log(`[logAction] hasNewColumns: ${hasNewColumns}`);

      // Map action string to enum value (with fallback)
      // Keep the original action string for old schema compatibility
      const actionEnumMap: Record<string, string> = {
        approved: 'approved',
        rejected: 'rejected',
        created: 'created',
        updated: 'updated',
        deleted: 'deleted',
      };

      // Extract base action from "listing.approved" format
      const baseAction = action.includes('.') ? action.split('.').pop() || action : action;
      const actionEnum = actionEnumMap[baseAction.toLowerCase()] || baseAction;

      // Map entityType to module
      const moduleMap: Record<string, string> = {
        listing: 'listings',
        user: 'users',
        customer: 'users',
        agency: 'agencies',
        admin: 'admin_users',
        admin_user: 'admin_users',
        role: 'roles',
        permission: 'permissions',
      };

      const module = moduleMap[entityType.toLowerCase()] || 'other';

      if (hasNewColumns) {
        // Check if metadata column exists
        let hasMetadataColumn = false;
        try {
          const metadataColumnCheck = await this.auditLogsRepository.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'audit_logs' 
            AND column_name = 'metadata'
            LIMIT 1
          `);
          hasMetadataColumn = Array.isArray(metadataColumnCheck) && metadataColumnCheck.length > 0;
        } catch (checkError) {
          // If check fails, assume column doesn't exist
          hasMetadataColumn = false;
          console.warn(
            'Could not check for metadata column, assuming it does not exist:',
            checkError,
          );
        }

        // Use new schema with enum types
        const logData: Partial<AuditLog> & { payload?: Record<string, unknown> } = {
          module: module as AuditModule,
          actorType: ActorType.ADMIN,
          actorId,
          action: actionEnum as AuditAction,
          entityType,
          entityId,
        };

        // Only include payload if provided
        if (payload) {
          logData.payload = payload;
        }

        // Only include metadata if column exists AND payload is provided
        if (hasMetadataColumn && payload) {
          logData.metadata = payload;
        }

        const log = this.auditLogsRepository.create(logData);

        // Try to save - if it fails due to metadata column, catch and retry without it
        let saved: AuditLog;
        try {
          const saveResult = await this.auditLogsRepository.save(log);
          saved = Array.isArray(saveResult) ? saveResult[0] : saveResult;
        } catch (saveError: unknown) {
          // If save fails and error mentions metadata column, retry without it
          const errorMessage = getErrorMessage(saveError) || '';
          const errorCode = (saveError as { code?: string })?.code || '';

          if (
            errorMessage.includes('metadata') ||
            (errorMessage.includes('column') && errorMessage.includes('does not exist')) ||
            errorCode === '42703' // PostgreSQL undefined column error
          ) {
            console.warn(
              `Save failed due to metadata column issue (${errorMessage}), retrying without metadata field`,
            );

            // Create new log data without metadata
            const logDataWithoutMetadata: Partial<AuditLog> & {
              payload?: Record<string, unknown>;
            } = {
              module: module as AuditModule,
              actorType: ActorType.ADMIN,
              actorId,
              action: actionEnum as AuditAction,
              entityType,
              entityId,
            };

            if (payload) {
              logDataWithoutMetadata.payload = payload;
            }

            // Explicitly do NOT include metadata
            const logWithoutMetadata = this.auditLogsRepository.create(logDataWithoutMetadata);

            // Double-check: remove metadata if it somehow got added
            if ((logWithoutMetadata as unknown as Record<string, unknown>).metadata !== undefined) {
              delete (logWithoutMetadata as unknown as Record<string, unknown>).metadata;
            }

            const saveResult = await this.auditLogsRepository.save(logWithoutMetadata);
            saved = Array.isArray(saveResult) ? saveResult[0] : saveResult;
          } else {
            // Re-throw if it's a different error
            throw saveError;
          }
        }

        console.log(`✅ Audit log saved: ${action} on ${entityType} ${entityId} by ${actorId}`);
        return saved;
      } else {
        // Use old schema with raw SQL
        console.log(`[logAction] Using old schema (no new columns detected)`);
        const timestampCheck = await this.auditLogsRepository.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = 'audit_logs' 
          AND (column_name = 'created_at' OR column_name = 'timestamp')
        `);

        const timestampColumn = (timestampCheck as { column_name: string }[]).find(
          (c) => c.column_name === 'created_at',
        )
          ? 'created_at'
          : 'timestamp';

        console.log(`[logAction] Using timestamp column: ${timestampColumn}`);
        console.log(`[logAction] Executing INSERT with params:`, {
          actorId,
          action,
          entityType,
          entityId,
          payload: payload ? JSON.stringify(payload) : null,
        });

        const result = await this.auditLogsRepository.query(
          `
          INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload, ${timestampColumn})
          VALUES ($1, $2, $3, $4, $5, NOW())
          RETURNING *
        `,
          [actorId, action, entityType, entityId, payload ? JSON.stringify(payload) : null],
        );

        if (!result || result.length === 0) {
          console.error('❌ Audit log INSERT returned no rows');
          return null;
        }

        console.log(
          `✅ Audit log saved (old schema): ${action} on ${entityType} ${entityId} by ${actorId}, ID: ${result[0].id}`,
        );
        return result[0] as AuditLog;
      }
    } catch (error) {
      console.error('❌ Failed to save audit log:', {
        actorId,
        action,
        entityType,
        entityId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      // Don't throw - audit logging should never break the main operation
      // Return null to indicate failure, but allow the operation to continue
      return null;
    }
  }

  async getAuditLogs(
    entityType?: string,
    entityId?: string,
    limit = 500,
    offset = 0,
  ): Promise<{ data: AuditLog[]; total: number; page: number; limit: number; totalPages: number }> {
    try {
      // Get all existing columns to build a robust query (handles different migration states)
      const allColumnsResult = await this.auditLogsRepository.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'audit_logs'
        ORDER BY ordinal_position
      `);
      const existingColumns = new Set(
        (allColumnsResult as { column_name: string }[]).map((c) => c.column_name),
      );

      const hasNewColumns = existingColumns.has('module');

      // Determine timestamp column name
      const timestampColumn = existingColumns.has('created_at') ? 'created_at' : 'timestamp';
      if (!existingColumns.has(timestampColumn)) {
        throw new BadRequestException(
          'Audit logs table is missing timestamp column (created_at or timestamp). Please run database migrations.',
        );
      }

      // Ensure required columns exist
      const required = ['id', 'actor_id', 'action', 'entity_type', 'entity_id'];
      const missing = required.filter((col) => !existingColumns.has(col));
      if (missing.length > 0) {
        throw new BadRequestException(
          `Audit logs table is missing required columns: ${missing.join(', ')}. Please run database migrations.`,
        );
      }

      // Build SELECT clause - only include columns that exist (payload may be absent in new schema)
      const selectColumns: string[] = [];
      if (existingColumns.has('id')) selectColumns.push('id');
      if (existingColumns.has('actor_id')) selectColumns.push('actor_id as "actorId"');
      if (existingColumns.has('action')) selectColumns.push('action');
      if (existingColumns.has('entity_type')) selectColumns.push('entity_type as "entityType"');
      if (existingColumns.has('entity_id')) selectColumns.push('entity_id as "entityId"');
      if (existingColumns.has('payload')) selectColumns.push('payload');
      selectColumns.push(`${timestampColumn} as "createdAt"`);

      // Add new columns if they exist (check each one individually)
      if (hasNewColumns) {
        // Check which new columns actually exist
        const newColumnsCheck = await this.auditLogsRepository.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = 'audit_logs' 
          AND column_name IN ('module', 'actor_type', 'actor_name', 'actor_email', 'action_description', 
                              'entity_name', 'changes', 'ip_address', 'user_agent', 'request_id', 
                              'session_id', 'metadata', 'success', 'error_message')
        `);

        const existingNewColumns = (newColumnsCheck as { column_name: string }[]).map(
          (c) => c.column_name,
        );

        if (existingNewColumns.includes('module')) {
          selectColumns.push('module');
        }
        if (existingNewColumns.includes('actor_type')) {
          selectColumns.push('actor_type as "actorType"');
        }
        if (existingNewColumns.includes('actor_name')) {
          selectColumns.push('actor_name as "actorName"');
        }
        if (existingNewColumns.includes('actor_email')) {
          selectColumns.push('actor_email as "actorEmail"');
        }
        if (existingNewColumns.includes('action_description')) {
          selectColumns.push('action_description as "actionDescription"');
        }
        if (existingNewColumns.includes('entity_name')) {
          selectColumns.push('entity_name as "entityName"');
        }
        if (existingNewColumns.includes('changes')) {
          selectColumns.push('changes');
        }
        if (existingNewColumns.includes('ip_address')) {
          selectColumns.push('ip_address as "ipAddress"');
        }
        if (existingNewColumns.includes('user_agent')) {
          selectColumns.push('user_agent as "userAgent"');
        }
        if (existingNewColumns.includes('request_id')) {
          selectColumns.push('request_id as "requestId"');
        }
        if (existingNewColumns.includes('session_id')) {
          selectColumns.push('session_id as "sessionId"');
        }
        if (existingNewColumns.includes('metadata')) {
          selectColumns.push('metadata');
        }
        if (existingNewColumns.includes('success')) {
          selectColumns.push('success');
        }
        if (existingNewColumns.includes('error_message')) {
          selectColumns.push('error_message as "errorMessage"');
        }
      }

      let query = `SELECT ${selectColumns.join(', ')}`;

      query += `
        FROM audit_logs
        WHERE 1=1
      `;

      const params: (string | number | null)[] = [];
      let paramIndex = 1;

      if (entityType) {
        query += ` AND entity_type = $${paramIndex}`;
        params.push(entityType);
        paramIndex++;
      }

      if (entityId) {
        query += ` AND entity_id = $${paramIndex}`;
        params.push(entityId);
        paramIndex++;
      }

      // Get total count for pagination
      const countQuery = query.replace(/SELECT .* FROM/, 'SELECT COUNT(*) as total FROM');
      const countResult = await this.auditLogsRepository.query(
        countQuery,
        params.slice(0, params.length),
      );
      const total = parseInt(countResult[0]?.total || '0', 10);

      // Add pagination and ordering
      query += ` ORDER BY ${timestampColumn} DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit);
      params.push(offset);

      const auditLogs = await this.auditLogsRepository.query(query, params);

      console.log(
        `✅ getAuditLogs: Found ${auditLogs.length} audit logs (total: ${total}) for entityType=${entityType || 'ALL'}, entityId=${entityId || 'ALL'}`,
      );

      // Enrich with parsed payload/metadata and actor names
      const enrichedLogs = await Promise.all(
        auditLogs.map(async (log) => {
          const enriched = { ...log } as Record<string, unknown> & {
            actorId?: string;
            actorName?: string;
            actorEmail?: string;
            entityId?: string;
            entityType?: string;
          };
          // Handle both old payload and new metadata fields
          if (log.payload) {
            try {
              enriched.payload =
                typeof log.payload === 'string' ? JSON.parse(log.payload) : log.payload;
            } catch (e) {
              console.error('Error parsing audit log payload:', e);
              enriched.payload = log.payload;
            }
          }
          // If metadata exists, include it
          if ((log as Record<string, unknown>).metadata) {
            enriched.metadata = (log as Record<string, unknown>).metadata;
          }

          // Enrich actor name if missing
          if (!enriched.actorName && enriched.actorId) {
            try {
              // Check actor_type to determine which repository to use
              const actorType = enriched.actorType || 'admin'; // Default to admin for old logs

              if (actorType === 'admin' || actorType === 'admin_user') {
                const adminUser = await this.adminUsersRepository.findOne({
                  where: { id: enriched.actorId },
                });
                if (adminUser) {
                  const firstName = adminUser.profileData?.firstName;
                  const lastName = adminUser.profileData?.lastName;
                  enriched.actorName =
                    firstName && lastName
                      ? `${firstName} ${lastName}`
                      : firstName || adminUser.mobileNumber || enriched.actorId.substring(0, 8);
                  enriched.actorEmail = adminUser.profileData?.email;
                }
              } else if (actorType === 'customer') {
                const customer = await this.customersRepository.findOne({
                  where: { id: enriched.actorId },
                });
                if (customer) {
                  const firstName = customer.profileData?.firstName;
                  const lastName = customer.profileData?.lastName;
                  enriched.actorName =
                    firstName && lastName
                      ? `${firstName} ${lastName}`
                      : firstName || customer.mobileNumber || enriched.actorId.substring(0, 8);
                  enriched.actorEmail = customer.profileData?.email;
                }
              }
            } catch (error) {
              console.error(`Failed to enrich actor name for ${enriched.actorId}:`, error);
            }
          }

          // Enrich entity details (name, image) if missing
          if (enriched.entityId && !enriched.entityImage) {
            try {
              const entityType = enriched.entityType?.toLowerCase();

              if (entityType === 'listing' || entityType === 'listings') {
                const listing = await this.listingsRepository.findOne({
                  where: { id: enriched.entityId },
                  relations: ['media', 'address'],
                });
                if (listing) {
                  enriched.entityName = enriched.entityName || listing.title;
                  // Get first image if available
                  if (listing.media && listing.media.length > 0) {
                    const firstImage = listing.media[0];
                    enriched.entityImage =
                      firstImage.url ||
                      (firstImage.id
                        ? `${apiServerOrigin()}/api/v1/media/${firstImage.id}`
                        : null);
                  }
                  // Determine the actual category display name
                  let categoryDisplay = listing.propertyCategory || '-';

                  // Check for commercial sub-types (Qaraj, Ofis, Obyekt)
                  if (listing.propertyCategory === 'commercial' && listing.propertyDetails) {
                    const commercialType = (listing.propertyDetails as { commercialType?: string })
                      ?.commercialType;
                    if (commercialType === 'garage') {
                      categoryDisplay = 'garage'; // Will be translated to "Qaraj" in frontend
                    } else if (commercialType === 'office') {
                      categoryDisplay = 'office'; // Will be translated to "Ofis" in frontend
                    } else if (commercialType === 'object') {
                      categoryDisplay = 'object'; // Will be translated to "Obyekt" in frontend
                    }
                  }

                  // Check for building type (Yeni tikili, Köhnə tikili)
                  if (listing.propertyCategory === 'apartments' && listing.propertyDetails) {
                    const buildingType = (listing.propertyDetails as { buildingType?: string })
                      ?.buildingType;
                    if (buildingType === 'new') {
                      categoryDisplay = 'new_construction'; // Yeni tikili
                    } else if (buildingType === 'old') {
                      categoryDisplay = 'old_construction'; // Köhnə tikili
                    }
                  }

                  // Check for houses (Həyət evi/Bağ evi)
                  if (listing.propertyCategory === 'houses') {
                    categoryDisplay = 'houses'; // Həyət evi/Bağ evi
                  }

                  // Add detailed info for Mövzu column
                  enriched.entityDetails = {
                    category: categoryDisplay,
                    area: listing.propertyDetails?.area
                      ? `${listing.propertyDetails.area} m²`
                      : '-',
                    rooms: listing.propertyDetails?.roomCount || '-',
                    city: listing.address?.city || '-',
                    district: listing.address?.district || '-',
                    street: listing.address?.street || '-',
                    price: `${listing.price} AZN`,
                    type: listing.listingType,
                  };
                }
              } else if (entityType === 'agency' || entityType === 'agencies') {
                const agency = await this.agenciesRepository.findOne({
                  where: { id: enriched.entityId },
                });
                if (agency) {
                  enriched.entityName = enriched.entityName || agency.name;
                  enriched.entityImage = agency.logoUrl || null;
                  // Add detailed info for Mövzu column
                  enriched.entityDetails = {
                    name: agency.name,
                    address: agency.address || '-',
                    workingHours: agency.workingHours || '-',
                    isActive: agency.isActive ? 'Aktiv' : 'Qeyri-aktiv',
                    description: agency.description || '-',
                  };
                }
              } else if (
                entityType === 'user' ||
                entityType === 'customer' ||
                entityType === 'users' ||
                entityType === 'customers'
              ) {
                const customer = await this.customersRepository.findOne({
                  where: { id: enriched.entityId },
                });
                if (customer) {
                  const firstName = customer.profileData?.firstName;
                  const lastName = customer.profileData?.lastName;
                  enriched.entityName =
                    enriched.entityName ||
                    (firstName && lastName
                      ? `${firstName} ${lastName}`
                      : firstName || customer.mobileNumber);
                  enriched.entityImage = customer.profileData?.avatarUrl || null;
                  // Add detailed info for Mövzu column
                  enriched.entityDetails = {
                    name:
                      firstName && lastName
                        ? `${firstName} ${lastName}`
                        : firstName || customer.mobileNumber,
                    email: customer.profileData?.email || '-',
                    phone: customer.mobileNumber,
                    userType: customer.userType === 'agent' ? 'Vasitəçi' : 'Mülkiyyətçi',
                    isVerified: customer.isVerified ? 'Təsdiqlənmiş' : 'Təsdiqlənməmiş',
                    tier: customer.tier || '-',
                  };
                }
              } else if (
                entityType === 'admin' ||
                entityType === 'admin_user' ||
                entityType === 'admin_users'
              ) {
                const adminUser = await this.adminUsersRepository.findOne({
                  where: { id: enriched.entityId },
                });
                if (adminUser) {
                  const firstName = adminUser.profileData?.firstName;
                  const lastName = adminUser.profileData?.lastName;
                  enriched.entityName =
                    enriched.entityName ||
                    (firstName && lastName
                      ? `${firstName} ${lastName}`
                      : firstName || adminUser.mobileNumber);
                  enriched.entityImage = adminUser.profileData?.avatarUrl || null;
                  // Add detailed info for Mövzu column
                  enriched.entityDetails = {
                    name:
                      firstName && lastName
                        ? `${firstName} ${lastName}`
                        : firstName || adminUser.mobileNumber,
                    email: adminUser.profileData?.email || '-',
                    phone: adminUser.mobileNumber,
                  };
                }
              } else if (entityType === 'role' || entityType === 'roles') {
                const role = await this.rolesRepository.findOne({
                  where: { id: enriched.entityId },
                });
                if (role) {
                  enriched.entityName = enriched.entityName || role.name;
                  enriched.entityDetails = {
                    name: role.name,
                    description: role.description || '-',
                  };
                }
              } else if (entityType === 'permission' || entityType === 'permissions') {
                const permission = await this.permissionsRepository.findOne({
                  where: { id: enriched.entityId },
                });
                if (permission) {
                  enriched.entityName = enriched.entityName || permission.key;
                  enriched.entityDetails = {
                    key: permission.key,
                    description: permission.description || '-',
                  };
                }
              } else if (entityType === 'transaction' || entityType === 'transactions') {
                const transaction = await this.transactionRepository.findOne({
                  where: { id: enriched.entityId },
                });
                if (transaction) {
                  enriched.entityName =
                    enriched.entityName || `Transaction ${transaction.id.substring(0, 8)}...`;
                  enriched.entityDetails = {
                    amount: `${transaction.amount} AZN`,
                    status: transaction.status || '-',
                    paymentProvider: transaction.paymentProvider || '-',
                    transactionId: transaction.id.substring(0, 8) + '...',
                  };
                }
              } else if (entityType === 'promotion' || entityType === 'promotions') {
                const promotion = await this.promotionRepository.findOne({
                  where: { id: enriched.entityId },
                  relations: ['listing'],
                });
                if (promotion) {
                  enriched.entityName =
                    enriched.entityName ||
                    (promotion.listing?.title
                      ? `${promotion.type} - ${promotion.listing.title}`
                      : promotion.type);
                  enriched.entityDetails = {
                    type: promotion.type,
                    listingTitle: promotion.listing?.title || '-',
                    status: promotion.status || '-',
                    startAt: promotion.startAt
                      ? new Date(promotion.startAt).toLocaleDateString('az-AZ')
                      : '-',
                    endAt: promotion.endAt
                      ? new Date(promotion.endAt).toLocaleDateString('az-AZ')
                      : '-',
                  };
                }
              }
            } catch (error) {
              console.error(
                `Failed to enrich entity details for ${enriched.entityType} ${enriched.entityId}:`,
                error,
              );
            }
          }

          return enriched;
        }),
      );

      const page = Math.floor(offset / limit) + 1;
      const totalPages = Math.ceil(total / limit);

      return {
        data: enrichedLogs,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error: unknown) {
      console.error('Error in getAuditLogs:', error);
      console.error('Error details:', {
        message: getErrorMessage(error),
        stack: error instanceof Error ? error.stack : undefined,
        code: (error as { code?: string }).code,
        detail: (error as { detail?: string }).detail,
      });

      // If error is about missing columns, provide helpful message
      if (getErrorMessage(error).includes('does not exist')) {
        throw new BadRequestException(
          `Database migration required: Please run 'npm run db:migrate' to add new audit log columns. Error: ${getErrorMessage(error)}`,
        );
      }

      throw new BadRequestException(`Failed to fetch audit logs: ${getErrorMessage(error)}`);
    }
  }

  // Admin User Management Methods (separate from public users)
  async getAllAdminUsers(): Promise<AdminUser[]> {
    return this.adminUsersRepository.find({
      relations: ['adminRoles', 'adminRoles.role'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllPublicUsers(
    page: number = 1,
    limit: number = 20,
    search?: string,
  ): Promise<PaginatedResponse<Customer>> {
    const skip = (page - 1) * limit;

    const queryBuilder = this.customersRepository.createQueryBuilder('customer');

    if (search) {
      queryBuilder.where(
        '(customer.mobileNumber ILIKE :search OR customer.profileData::text ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const [data, total] = await queryBuilder
      .orderBy('customer.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updatePublicUser(
    userId: string,
    updateData: { profileData?: ProfileData; userType?: 'owner' | 'agent'; isVerified?: boolean },
    adminId: string,
  ): Promise<Customer> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer) {
      throw new NotFoundException('User not found');
    }

    // Update profile data if provided
    if (updateData.profileData) {
      customer.profileData = { ...customer.profileData, ...updateData.profileData };
    }

    // Update user type if provided
    if (updateData.userType !== undefined) {
      customer.userType = updateData.userType;
    }

    // Update verification status if provided
    const wasVerified = customer.isVerified;
    if (updateData.isVerified !== undefined) {
      customer.isVerified = updateData.isVerified;
    }

    const updatedCustomer = await this.customersRepository.save(customer);

    // Log to audit - use raw INSERT to ensure it works
    try {
      const profileData = updatedCustomer.profileData || {};
      const userName =
        profileData.firstName && profileData.lastName
          ? `${profileData.firstName} ${profileData.lastName}`
          : profileData.firstName || profileData.lastName || updatedCustomer.mobileNumber;
      const entityName = userName || updatedCustomer.mobileNumber || userId;
      const actionDesc = `Updated public user: ${entityName}`;
      const payloadJson = JSON.stringify({
        userName,
        changes: {
          profileData: !!updateData.profileData,
          userType: updateData.userType !== undefined,
          isVerified: updateData.isVerified !== undefined,
        },
      });
      const hasNewSchema = await this.auditLogsRepository.query(
        `SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name = 'module' LIMIT 1`,
      );
      if (hasNewSchema.length > 0) {
        try {
          await this.auditLogsRepository.query(
            `INSERT INTO audit_logs (module, actor_type, actor_id, action, entity_type, entity_id, entity_name, action_description, metadata)
             VALUES ('users'::audit_module_enum, 'admin'::actor_type_enum, $1, 'updated'::audit_action_enum, 'user', $2, $3, $4, $5::jsonb)`,
            [adminId, userId, entityName, actionDesc, payloadJson],
          );
        } catch {
          await this.auditLogsRepository.query(
            `INSERT INTO audit_logs (module, actor_type, actor_id, action, entity_type, entity_id, entity_name, action_description)
             VALUES ('users'::audit_module_enum, 'admin'::actor_type_enum, $1, 'updated'::audit_action_enum, 'user', $2, $3, $4)`,
            [adminId, userId, entityName, actionDesc],
          );
        }
      } else {
        const tsColRes = await this.auditLogsRepository.query(
          `SELECT column_name FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name IN ('created_at', 'timestamp') LIMIT 1`,
        );
        const tsCol = tsColRes[0]?.column_name || 'timestamp';
        await this.auditLogsRepository.query(
          `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload, ${tsCol}) VALUES ($1, $2, $3, $4, $5::jsonb, NOW())`,
          [adminId, 'user.updated', 'user', userId, payloadJson],
        );
      }
    } catch (auditError: unknown) {
      console.error(
        '❌ Failed to log public user update to audit log:',
        getErrorMessage(auditError),
      );
    }

    // Create admin notification if user was just verified
    if (!wasVerified && updatedCustomer.isVerified) {
      try {
        const profileData = updatedCustomer.profileData || {};
        const userName =
          profileData.firstName && profileData.lastName
            ? `${profileData.firstName} ${profileData.lastName}`
            : profileData.firstName || profileData.lastName || updatedCustomer.mobileNumber;
        const notification = await this.adminNotificationService.notifyUserVerified(
          updatedCustomer.id,
          userName,
        );

        // Broadcast notification via WebSocket
        try {
          await this.notificationGateway.broadcastNotification(notification);
        } catch (wsError: unknown) {
          console.warn(
            `⚠️ WebSocket broadcast failed for user verification notification:`,
            getErrorMessage(wsError),
          );
        }
      } catch (error: unknown) {
        console.error('❌ Error creating user verification notification:', error);
        // Don't fail update if notification fails
      }
    }

    return updatedCustomer;
  }

  async deletePublicUser(userId: string, adminId: string): Promise<void> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer) {
      throw new NotFoundException('User not found');
    }

    try {
      // Delete the user using delete() method which is more reliable than remove()
      // This will cascade delete listings, agency memberships, and join requests
      // due to ON DELETE CASCADE constraints in the database
      const result = await this.customersRepository.delete(userId);

      // Verify deletion was successful
      if (result.affected === 0) {
        throw new BadRequestException('Failed to delete user. No rows were affected.');
      }

      // Double-check: verify the user no longer exists
      const deletedCustomer = await this.customersRepository.findOne({ where: { id: userId } });
      if (deletedCustomer) {
        console.error('User still exists after deletion attempt:', userId);
        throw new BadRequestException(
          'Failed to delete user. User still exists after deletion attempt.',
        );
      }

      console.log(`Successfully deleted user: ${userId} (${customer.mobileNumber})`);

      // Log to audit - use raw INSERT
      try {
        const profileData = customer.profileData || {};
        const userName =
          profileData.firstName && profileData.lastName
            ? `${profileData.firstName} ${profileData.lastName}`
            : profileData.firstName || profileData.lastName || customer.mobileNumber;
        const entityName = userName || customer.mobileNumber || userId;
        const actionDesc = `Deleted public user: ${entityName}`;
        const payloadJson = JSON.stringify({ userName, mobileNumber: customer.mobileNumber });
        const hasNewSchema = await this.auditLogsRepository.query(
          `SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name = 'module' LIMIT 1`,
        );
        if (hasNewSchema.length > 0) {
          try {
            await this.auditLogsRepository.query(
              `INSERT INTO audit_logs (module, actor_type, actor_id, action, entity_type, entity_id, entity_name, action_description, metadata)
               VALUES ('users'::audit_module_enum, 'admin'::actor_type_enum, $1, 'deleted'::audit_action_enum, 'user', $2, $3, $4, $5::jsonb)`,
              [adminId, userId, entityName, actionDesc, payloadJson],
            );
          } catch {
            await this.auditLogsRepository.query(
              `INSERT INTO audit_logs (module, actor_type, actor_id, action, entity_type, entity_id, entity_name, action_description)
               VALUES ('users'::audit_module_enum, 'admin'::actor_type_enum, $1, 'deleted'::audit_action_enum, 'user', $2, $3, $4)`,
              [adminId, userId, entityName, actionDesc],
            );
          }
        } else {
          const timestampCol = await this.auditLogsRepository.query(
            `SELECT column_name FROM information_schema.columns WHERE table_name = 'audit_logs' AND column_name IN ('created_at', 'timestamp') LIMIT 1`,
          );
          const tsCol = timestampCol[0]?.column_name || 'timestamp';
          await this.auditLogsRepository.query(
            `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, payload, ${tsCol}) VALUES ($1, $2, $3, $4, $5::jsonb, NOW())`,
            [adminId, 'user.deleted', 'user', userId, payloadJson],
          );
        }
      } catch (auditError: unknown) {
        console.error(
          '❌ Failed to log public user deletion to audit log:',
          getErrorMessage(auditError),
        );
      }
    } catch (error: unknown) {
      // If it's already a known exception, re-throw it
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }

      // Log the error for debugging
      console.error('Error deleting public user:', error);
      console.error('User ID:', userId);
      console.error(
        'Error details:',
        getErrorMessage(error),
        error instanceof Error ? error.stack : undefined,
      );

      // Re-throw with a more user-friendly message
      throw new BadRequestException(`Failed to delete user: ${getErrorMessage(error)}`);
    }
  }

  async bulkDeleteUsers(userIds: string[], adminId: string): Promise<{ deleted: number }> {
    if (!userIds || userIds.length === 0) {
      throw new BadRequestException('No user IDs provided');
    }

    const users = await this.customersRepository.find({
      where: { id: In(userIds) },
    });

    if (users.length === 0) {
      throw new NotFoundException('No users found');
    }

    // Delete users
    await this.customersRepository.delete({ id: In(userIds) });

    // Log audit for each deleted user
    for (const user of users) {
      await this.logAction(adminId, 'user.bulk_deleted', 'user', user.id, {
        mobileNumber: user.mobileNumber,
        userType: user.userType,
      });
    }

    return { deleted: users.length };
  }

  async createAdminUser(data: {
    mobileNumber: string;
    password: string;
    profileData?: ProfileData;
  }): Promise<AdminUser> {
    // Normalize mobile number - remove all non-digits
    const normalizedMobile = data.mobileNumber.replace(/\D/g, '');

    // Check if admin user already exists
    const existing = await this.adminUsersRepository.findOne({
      where: { mobileNumber: normalizedMobile },
    });

    if (existing) {
      throw new BadRequestException('Admin user with this mobile number already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 10);

    const adminUser = this.adminUsersRepository.create({
      mobileNumber: normalizedMobile,
      passwordHash,
      profileData: data.profileData,
      isActive: true,
    });

    return this.adminUsersRepository.save(adminUser);
  }

  async updateAdminUser(
    adminUserId: string,
    data: {
      profileData?: ProfileData;
      password?: string;
      isActive?: boolean;
    },
  ): Promise<AdminUser> {
    const adminUser = await this.adminUsersRepository.findOne({ where: { id: adminUserId } });
    if (!adminUser) {
      throw new NotFoundException('Admin user not found');
    }

    // Check if trying to update super admin
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId },
      relations: ['role'],
    });
    if (admin && admin.role?.name === 'super_admin') {
      throw new BadRequestException('Cannot modify super admin user');
    }

    if (data.profileData) {
      adminUser.profileData = { ...adminUser.profileData, ...data.profileData };
    }

    if (data.password) {
      adminUser.passwordHash = await bcrypt.hash(data.password, 10);
    }

    if (data.isActive !== undefined) {
      adminUser.isActive = data.isActive;
    }

    return await this.adminUsersRepository.save(adminUser);
  }

  async deleteAdminUser(adminUserId: string): Promise<void> {
    const adminUser = await this.adminUsersRepository.findOne({ where: { id: adminUserId } });
    if (!adminUser) {
      throw new NotFoundException('Admin user not found');
    }

    // Check if trying to delete super admin
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId },
      relations: ['role'],
    });
    if (admin && admin.role?.name === 'super_admin') {
      throw new BadRequestException('Cannot delete super admin user');
    }

    // Delete admin role assignments first
    await this.adminsRepository.delete({ adminUserId });

    // Delete admin user
    await this.adminUsersRepository.remove(adminUser);
  }

  async assignRoleToAdminUser(
    adminUserId: string,
    roleId: string | null,
    adminId: string,
  ): Promise<Admin | null> {
    const adminUser = await this.adminUsersRepository.findOne({ where: { id: adminUserId } });
    if (!adminUser) {
      throw new NotFoundException('Admin user not found');
    }

    // Check if admin user already has an admin role
    const existingAdmin = await this.adminsRepository.findOne({
      where: { adminUserId },
    });

    // If roleId is null or empty, remove the role
    if (!roleId || roleId.trim() === '') {
      if (existingAdmin) {
        const previousRoleId = existingAdmin.roleId;
        await this.adminsRepository.remove(existingAdmin);

        // Log audit
        await this.logAction(adminId, 'admin_user.role.removed', 'admin', existingAdmin.id, {
          adminUserId,
          previousRoleId,
        });

        return null;
      }
      // No existing admin role, nothing to remove
      return null;
    }

    const role = await this.rolesRepository.findOne({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Prevent assigning super_admin role
    if (role.name === 'super_admin') {
      throw new BadRequestException(
        'Cannot assign super_admin role. Super admin can only be the first registered user.',
      );
    }

    if (existingAdmin) {
      // Update existing admin role
      const previousRoleId = existingAdmin.roleId;
      existingAdmin.roleId = roleId;
      await this.adminsRepository.save(existingAdmin);

      // Log audit
      await this.logAction(adminId, 'admin_user.role.updated', 'admin', existingAdmin.id, {
        adminUserId,
        roleId,
        previousRoleId,
      });

      return existingAdmin;
    } else {
      // Create new admin role
      const admin = this.adminsRepository.create({
        adminUserId,
        roleId,
      });

      const saved = await this.adminsRepository.save(admin);

      // Log audit
      await this.logAction(adminId, 'admin_user.role.assigned', 'admin', saved.id, {
        adminUserId,
        roleId,
      });

      return saved;
    }
  }

  async getAllRoles(sortFirstByName?: string): Promise<Role[]> {
    const roles = await this.rolesRepository.find({
      relations: ['permissions'],
      order: { name: 'ASC' },
    });

    // If sortFirstByName is provided, move that role to the beginning
    if (sortFirstByName) {
      const priorityIndex = roles.findIndex((role) => role.name === sortFirstByName);
      if (priorityIndex > 0) {
        const [priorityRole] = roles.splice(priorityIndex, 1);
        roles.unshift(priorityRole);
      }
    }

    return roles;
  }

  async getAllPermissions(): Promise<Permission[]> {
    return this.permissionsRepository.find({
      order: { key: 'ASC' },
    });
  }

  async isUserAdmin(userId: string): Promise<boolean> {
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId: userId },
    });
    return !!admin;
  }

  async isUserSuperAdmin(userId: string): Promise<boolean> {
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId: userId },
      relations: ['role'],
    });

    if (!admin || !admin.role) {
      return false;
    }

    return admin.role.name === 'super_admin';
  }

  // Create or get permission by key
  async createOrGetPermission(
    key: string,
    description?: string,
    adminId?: string,
  ): Promise<Permission> {
    let permission = await this.permissionsRepository.findOne({ where: { key } });

    if (!permission) {
      permission = this.permissionsRepository.create({
        key,
        description: description || `Permission for ${key}`,
      });
      permission = await this.permissionsRepository.save(permission);
      if (adminId) {
        await this.auditLogService.logAdminAction({
          adminId,
          module: AuditModule.PERMISSIONS,
          action: 'created',
          entityType: 'permission',
          entityId: permission.id,
          entityName: permission.key,
        });
      }
    }

    return permission;
  }

  // Create multiple permissions by keys
  async createOrGetPermissions(permissionKeys: string[], adminId?: string): Promise<Permission[]> {
    const permissions: Permission[] = [];

    for (const key of permissionKeys) {
      const permission = await this.createOrGetPermission(key, undefined, adminId);
      permissions.push(permission);
    }

    return permissions;
  }

  // Role Management Methods
  async createRole(
    name: string,
    description: string,
    permissionIds: string[],
    adminId: string,
  ): Promise<Role> {
    // Check if role already exists
    const existing = await this.rolesRepository.findOne({ where: { name } });
    if (existing) {
      throw new BadRequestException(`Role with name "${name}" already exists`);
    }

    // Verify all permissions exist
    const permissions = await this.permissionsRepository.find({
      where: { id: In(permissionIds) },
    });
    if (permissions.length !== permissionIds.length) {
      throw new BadRequestException('One or more permissions not found');
    }

    // Create role
    const role = this.rolesRepository.create({
      name,
      description,
      permissions,
    });

    const saved = await this.rolesRepository.save(role);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.ROLES,
      action: 'created',
      entityType: 'role',
      entityId: saved.id,
      entityName: saved.name,
    });
    return saved;
  }

  async updateRolePermissions(
    roleId: string,
    permissionIds: string[],
    adminId: string,
  ): Promise<Role> {
    const role = await this.rolesRepository.findOne({
      where: { id: roleId },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Prevent modifying super_admin role
    if (role.name === 'super_admin') {
      throw new BadRequestException('Cannot modify super_admin role permissions');
    }

    // Verify all permissions exist
    const permissions = await this.permissionsRepository.find({
      where: { id: In(permissionIds) },
    });
    if (permissions.length !== permissionIds.length) {
      throw new BadRequestException('One or more permissions not found');
    }

    // Update permissions
    role.permissions = permissions;
    const saved = await this.rolesRepository.save(role);
    await this.auditLogService.logAdminAction({
      adminId,
      module: AuditModule.ROLES,
      action: 'updated',
      entityType: 'role',
      entityId: roleId,
      entityName: role.name,
      metadata: { permissionCount: permissionIds.length },
    });
    return saved;
  }

  async getRoleWithPermissions(roleId: string): Promise<Role | null> {
    return this.rolesRepository.findOne({
      where: { id: roleId },
      relations: ['permissions'],
    });
  }

  async deleteRole(roleId: string, adminId: string): Promise<void> {
    const role = await this.rolesRepository.findOne({
      where: { id: roleId },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Prevent deleting super_admin role
    if (role.name === 'super_admin') {
      throw new BadRequestException('Cannot delete super_admin role');
    }

    // Check if any admin users are assigned to this role
    const adminsWithRole = await this.adminsRepository.find({
      where: { roleId },
    });

    if (adminsWithRole.length > 0) {
      throw new BadRequestException(
        `Cannot delete role "${role.name}" because it is assigned to ${adminsWithRole.length} admin user(s). Please reassign or remove these users first.`,
      );
    }

    // Log audit before deletion
    await this.logAction(adminId, 'role.deleted', 'role', roleId, {
      roleName: role.name,
      roleId,
    });

    // Delete the role (TypeORM will automatically remove the many-to-many relations)
    await this.rolesRepository.remove(role);
  }

  // Admin User Management Methods
  async getAdminUserWithRole(adminUserId: string): Promise<any> {
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId },
      relations: ['role', 'role.permissions', 'adminUser'],
    });

    if (!admin) {
      return null;
    }

    return {
      id: admin.adminUser.id,
      mobileNumber: admin.adminUser.mobileNumber,
      profileData: admin.adminUser.profileData,
      isActive: admin.adminUser.isActive,
      role: {
        id: admin.role.id,
        name: admin.role.name,
        description: admin.role.description,
        permissions: admin.role.permissions || [],
      },
      createdAt: admin.adminUser.createdAt,
      updatedAt: admin.adminUser.updatedAt,
    };
  }

  async getAllAdminUsersWithRoles(): Promise<any[]> {
    // Query from admin_users table and left join with admins and roles
    // This ensures admin users without roles are still included
    const adminUsers = await this.adminUsersRepository.find({
      relations: ['adminRoles', 'adminRoles.role', 'adminRoles.role.permissions'],
    });

    return adminUsers.map((adminUser) => {
      // Get the first admin role (admin users can have multiple roles, but we'll use the first one)
      const adminRole = adminUser.adminRoles?.[0];
      const role = adminRole?.role;

      return {
        id: adminUser.id,
        mobileNumber: adminUser.mobileNumber,
        profileData: adminUser.profileData,
        isActive: adminUser.isActive,
        role: role
          ? {
              id: role.id,
              name: role.name,
              description: role.description,
              permissions: role.permissions || [],
            }
          : null,
        createdAt: adminUser.createdAt,
        updatedAt: adminUser.updatedAt,
      };
    });
  }

  async createAdminUserWithRole(
    data: {
      mobileNumber: string;
      password: string;
      profileData?: ProfileData;
    },
    roleId: string,
  ): Promise<AdminUser> {
    // Create admin user
    const adminUser = await this.createAdminUser(data);

    // Assign role
    await this.assignRoleToAdminUser(adminUser.id, roleId, adminUser.id);

    return adminUser;
  }

  // Statistics Methods
  async getStatistics(startDate?: Date, endDate?: Date): Promise<any> {
    try {
      // Build date filter if provided
      const dateWhere = startDate && endDate ? { createdAt: Between(startDate, endDate) } : {};

      // Listings Statistics
      const totalListings = await this.listingsRepository.count({
        where: dateWhere,
      });
      const pendingListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.PENDING },
      });
      const approvedListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.APPROVED },
      });
      const publishedListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.PUBLISHED },
      });
      const rejectedListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.REJECTED },
      });
      const draftListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.DRAFT },
      });

      // Listings by status (for chart)
      const listingsByStatus = [
        { name: 'Pending', value: pendingListings, color: '#F59E0B' },
        { name: 'Approved', value: approvedListings, color: '#10B981' },
        { name: 'Published', value: publishedListings, color: '#3B82F6' },
        { name: 'Rejected', value: rejectedListings, color: '#EF4444' },
        { name: 'Draft', value: draftListings, color: '#6B7280' },
      ];

      // Agencies Statistics
      const totalAgencies = await this.adminsRepository.manager.query(
        `SELECT COUNT(*) as count FROM agencies WHERE is_active = true`,
      );
      const agenciesCount = parseInt(totalAgencies[0]?.count || '0', 10);

      // Users Statistics (Public Customers)
      const totalUsers = await this.customersRepository.count({
        where: dateWhere,
      });
      const verifiedUsers = await this.customersRepository.count({
        where: { ...dateWhere, isVerified: true },
      });
      const unverifiedUsers = totalUsers - verifiedUsers;

      // Users by verification status (for chart)
      const usersByVerification = [
        { name: 'Verified', value: verifiedUsers, color: '#10B981' },
        { name: 'Unverified', value: unverifiedUsers, color: '#F59E0B' },
      ];

      // Admin Users Statistics
      const totalAdminUsers = await this.adminUsersRepository.count({
        where: dateWhere,
      });
      const activeAdminUsers = await this.adminUsersRepository.count({
        where: { ...dateWhere, isActive: true },
      });
      const inactiveAdminUsers = totalAdminUsers - activeAdminUsers;

      // Admin users by status (for chart)
      const adminUsersByStatus = [
        { name: 'Active', value: activeAdminUsers, color: '#10B981' },
        { name: 'Inactive', value: inactiveAdminUsers, color: '#6B7280' },
      ];

      // Roles Statistics
      const totalRoles = await this.rolesRepository.count();
      const rolesWithPermissions = await this.rolesRepository
        .createQueryBuilder('role')
        .leftJoin('role.permissions', 'permission')
        .groupBy('role.id')
        .having('COUNT(permission.id) > 0')
        .getCount();

      // Audit Logs Statistics
      const defaultStartDate =
        startDate ||
        (() => {
          const date = new Date();
          date.setDate(date.getDate() - 30);
          return date;
        })();
      const defaultEndDate = endDate || new Date();

      const recentAuditLogs = await this.auditLogsRepository
        .createQueryBuilder('audit')
        .where('audit.createdAt >= :startDate AND audit.createdAt <= :endDate', {
          startDate: defaultStartDate,
          endDate: defaultEndDate,
        })
        .getCount();

      // Audit logs by action type
      const auditLogsByAction = await this.auditLogsRepository
        .createQueryBuilder('audit')
        .select('audit.action', 'action')
        .addSelect('COUNT(*)', 'count')
        .where('audit.createdAt >= :startDate AND audit.createdAt <= :endDate', {
          startDate: defaultStartDate,
          endDate: defaultEndDate,
        })
        .groupBy('audit.action')
        .orderBy('count', 'DESC')
        .limit(10)
        .getRawMany();

      const auditLogsByActionChart = auditLogsByAction.map((item) => ({
        name: item.action || 'Unknown',
        value: parseInt(item.count, 10),
      }));

      // Business Applications Statistics
      const [businessAppsPending, businessAppsApproved, businessAppsRejected] = await Promise.all([
        this.businessApplicationRepository.count({
          where: { status: BusinessApplicationStatus.PENDING },
        }),
        this.businessApplicationRepository.count({
          where: { status: BusinessApplicationStatus.APPROVED },
        }),
        this.businessApplicationRepository.count({
          where: { status: BusinessApplicationStatus.REJECTED },
        }),
      ]);

      // Residential Complexes Statistics
      const totalResidentialComplexes = await this.residentialComplexRepository.count();

      // Support Tickets Statistics (via service for consistency)
      const ticketStats = await this.supportTicketsAdminService.getTicketStatistics();

      // Transactions Statistics
      const [transactionsTotal, transactionsCompleted, transactionsRevenue] = await Promise.all([
        this.transactionRepository.count(),
        this.transactionRepository.count({ where: { status: TransactionStatus.COMPLETED } }),
        this.transactionRepository
          .createQueryBuilder('t')
          .select('COALESCE(SUM(t.amount), 0)', 'total')
          .where('t.status = :status', { status: TransactionStatus.COMPLETED })
          .getRawOne(),
      ]);
      const totalRevenue = parseFloat(transactionsRevenue?.total ?? '0');

      // Newsletter Subscribers
      const newsletterSubscribersTotal = await this.newsletterSubscriberRepository.count();

      // User Packages (Subscriptions) Statistics
      const [userPackagesActive, userPackagesPending] = await Promise.all([
        this.userPackageRepository.count({ where: { status: UserPackageStatus.ACTIVE } }),
        this.userPackageRepository.count({ where: { status: UserPackageStatus.PENDING } }),
      ]);

      // Promotions Statistics
      const now = new Date();
      const activePromotions = await this.promotionRepository.count({
        where: { status: PromotionStatus.ACTIVE },
      });

      // Trials Statistics (via service)
      const trialStats = await this.trialsAdminService.getTrialStats();

      // Locations Statistics
      const [citiesTotal, districtsTotal] = await Promise.all([
        this.cityRepository.count(),
        this.districtRepository.count(),
      ]);

      return {
        listings: {
          total: totalListings,
          pending: pendingListings,
          approved: approvedListings,
          published: publishedListings,
          rejected: rejectedListings,
          draft: draftListings,
          byStatus: listingsByStatus,
        },
        agencies: {
          total: agenciesCount,
        },
        users: {
          total: totalUsers,
          verified: verifiedUsers,
          unverified: unverifiedUsers,
          byVerification: usersByVerification,
        },
        adminUsers: {
          total: totalAdminUsers,
          active: activeAdminUsers,
          inactive: inactiveAdminUsers,
          byStatus: adminUsersByStatus,
        },
        roles: {
          total: totalRoles,
          withPermissions: rolesWithPermissions,
        },
        auditLogs: {
          recent30Days: recentAuditLogs,
          byAction: auditLogsByActionChart,
        },
        businessApplications: {
          total: businessAppsPending + businessAppsApproved + businessAppsRejected,
          pending: businessAppsPending,
          approved: businessAppsApproved,
          rejected: businessAppsRejected,
          byStatus: [
            { name: 'Pending', value: businessAppsPending, color: '#F59E0B' },
            { name: 'Approved', value: businessAppsApproved, color: '#10B981' },
            { name: 'Rejected', value: businessAppsRejected, color: '#EF4444' },
          ],
        },
        residentialComplexes: {
          total: totalResidentialComplexes,
        },
        supportTickets: {
          total: ticketStats.total,
          open: ticketStats.open,
          inProgress: ticketStats.inProgress,
          resolved: ticketStats.resolved,
          closed: ticketStats.closed,
          byStatus: [
            { name: 'Open', value: ticketStats.open, color: '#3B82F6' },
            { name: 'In Progress', value: ticketStats.inProgress, color: '#F59E0B' },
            { name: 'Resolved', value: ticketStats.resolved, color: '#10B981' },
            { name: 'Closed', value: ticketStats.closed, color: '#6B7280' },
          ],
        },
        transactions: {
          total: transactionsTotal,
          completed: transactionsCompleted,
          totalRevenue: totalRevenue,
        },
        newsletterSubscribers: {
          total: newsletterSubscribersTotal,
        },
        packages: {
          activeSubscriptions: userPackagesActive,
          pendingSubscriptions: userPackagesPending,
        },
        promotions: {
          active: activePromotions,
        },
        trials: {
          total: trialStats.totalTrials,
          active: trialStats.activeTrials,
          expired: trialStats.expiredTrials,
          converted: trialStats.convertedTrials,
        },
        locations: {
          cities: citiesTotal,
          districts: districtsTotal,
        },
      };
    } catch (error: unknown) {
      console.error('Error fetching statistics:', error);
      throw new BadRequestException(`Failed to fetch statistics: ${getErrorMessage(error)}`);
    }
  }

  // Advanced Statistics with Trends and Comparisons
  async getAdvancedStatistics(startDate: Date, endDate: Date): Promise<any> {
    try {
      // Calculate previous period for comparison
      const periodDays = Math.ceil(
        (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24),
      );
      const previousStartDate = new Date(startDate);
      previousStartDate.setDate(previousStartDate.getDate() - periodDays - 1);
      const previousEndDate = new Date(startDate);
      previousEndDate.setDate(previousEndDate.getDate() - 1);

      // Generate daily trend data for listings
      const listingsTrends = await this.generateDailyTrends(
        this.listingsRepository,
        'createdAt',
        startDate,
        endDate,
        (qb) =>
          qb.andWhere('listing.status IN (:...statuses)', {
            statuses: [ListingStatus.PUBLISHED, ListingStatus.APPROVED],
          }),
      );

      // Generate daily trend data for users
      const usersTrends = await this.generateDailyTrends(
        this.customersRepository,
        'createdAt',
        startDate,
        endDate,
      );

      // Generate daily trend data for revenue
      const revenueTrends = await this.generateRevenueTrends(startDate, endDate);

      // Calculate comparisons
      const listingsComparison = await this.calculateComparison(
        this.listingsRepository,
        'createdAt',
        startDate,
        endDate,
        previousStartDate,
        previousEndDate,
        (qb) =>
          qb.andWhere('listing.status IN (:...statuses)', {
            statuses: [ListingStatus.PUBLISHED, ListingStatus.APPROVED],
          }),
      );

      const usersComparison = await this.calculateComparison(
        this.customersRepository,
        'createdAt',
        startDate,
        endDate,
        previousStartDate,
        previousEndDate,
      );

      const financialComparison = await this.calculateFinancialComparison(
        startDate,
        endDate,
        previousStartDate,
        previousEndDate,
      );

      // Get popular listings (by view count)
      const popularListings = await this.listingsRepository
        .createQueryBuilder('listing')
        .select(['listing.id', 'listing.title', 'listing.viewCount'])
        .where('listing.status = :status', { status: ListingStatus.PUBLISHED })
        .andWhere('listing.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .orderBy('listing.viewCount', 'DESC')
        .limit(10)
        .getMany();

      // Calculate clicks from promotions meta
      const listingsWithClicks = await Promise.all(
        popularListings.map(async (listing) => {
          const promotions = await this.promotionRepository.find({
            where: { listingId: listing.id },
          });
          const totalClicks = promotions.reduce((sum, p) => sum + (p.meta?.clicks || 0), 0);
          return {
            id: listing.id,
            title: listing.title,
            views: listing.viewCount || 0,
            clicks: totalClicks,
          };
        }),
      );

      // User engagement metrics
      const activeUsers = await this.userActivityLogRepository
        .createQueryBuilder('activity')
        .select('COUNT(DISTINCT activity.customerId)', 'count')
        .where('activity.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .getRawOne();

      const newUsers = await this.customersRepository.count({
        where: { createdAt: Between(startDate, endDate) },
      });

      const returningUsers = await this.userActivityLogRepository
        .createQueryBuilder('activity')
        .select('activity.customerId', 'customerId')
        .addSelect('COUNT(*)', 'activityCount')
        .where('activity.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .groupBy('activity.customerId')
        .having('COUNT(*) > 1')
        .getRawMany();

      // Payment methods breakdown
      const paymentMethods = await this.transactionRepository
        .createQueryBuilder('transaction')
        .select('transaction.paymentMethod', 'method')
        .addSelect('COUNT(*)', 'count')
        .addSelect('SUM(transaction.amount)', 'amount')
        .where('transaction.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
        .groupBy('transaction.paymentMethod')
        .getRawMany();

      return {
        listings: {
          trends: listingsTrends,
          comparison: listingsComparison,
          popularListings: listingsWithClicks,
        },
        users: {
          trends: usersTrends,
          comparison: usersComparison,
          engagement: {
            activeUsers: parseInt(activeUsers?.count || '0', 10),
            newUsers,
            returningUsers: returningUsers.length,
          },
        },
        financial: {
          revenue: revenueTrends,
          transactions: await this.generateDailyTrends(
            this.transactionRepository,
            'createdAt',
            startDate,
            endDate,
            (qb) =>
              qb.andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED }),
          ),
          comparison: financialComparison,
          paymentMethods: paymentMethods.map((pm) => ({
            method: pm.method || 'Unknown',
            count: parseInt(pm.count || '0', 10),
            amount: parseFloat(pm.amount || '0'),
          })),
        },
      };
    } catch (error: unknown) {
      console.error('Error fetching advanced statistics:', error);
      throw new BadRequestException(
        `Failed to fetch advanced statistics: ${getErrorMessage(error)}`,
      );
    }
  }

  // Helper: Generate daily trend data
  private async generateDailyTrends(
    repository: Repository<any>,
    dateField: string,
    startDate: Date,
    endDate: Date,
    additionalFilter?: (qb: SelectQueryBuilder<Listing>) => void,
  ): Promise<Array<{ date: string; value: number }>> {
    const queryBuilder = repository
      .createQueryBuilder('entity')
      .select(`DATE(entity.${dateField})`, 'date')
      .addSelect('COUNT(*)', 'count')
      .where(`entity.${dateField} >= :startDate`, { startDate })
      .andWhere(`entity.${dateField} <= :endDate`, { endDate })
      .groupBy(`DATE(entity.${dateField})`)
      .orderBy(`DATE(entity.${dateField})`, 'ASC');

    if (additionalFilter) {
      additionalFilter(queryBuilder);
    }

    const results = await queryBuilder.getRawMany();

    // Fill in missing dates with 0
    const trends: Array<{ date: string; value: number }> = [];
    const currentDate = new Date(startDate);
    const end = new Date(endDate);

    while (currentDate <= end) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const result = results.find((r) => {
        const resultDate =
          r.date instanceof Date
            ? r.date.toISOString().split('T')[0]
            : r.date?.split('T')[0] || r.date;
        return resultDate === dateStr;
      });
      trends.push({
        date: dateStr,
        value: result ? parseInt(result.count, 10) : 0,
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return trends;
  }

  // Helper: Generate revenue trends
  private async generateRevenueTrends(
    startDate: Date,
    endDate: Date,
  ): Promise<Array<{ date: string; value: number }>> {
    const results = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('DATE(transaction.createdAt)', 'date')
      .addSelect('SUM(transaction.amount)', 'total')
      .where('transaction.createdAt >= :startDate', { startDate })
      .andWhere('transaction.createdAt <= :endDate', { endDate })
      .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
      .groupBy('DATE(transaction.createdAt)')
      .orderBy('DATE(transaction.createdAt)', 'ASC')
      .getRawMany();

    // Fill in missing dates with 0
    const trends: Array<{ date: string; value: number }> = [];
    const currentDate = new Date(startDate);
    const end = new Date(endDate);

    while (currentDate <= end) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const result = results.find((r) => {
        const resultDate =
          r.date instanceof Date
            ? r.date.toISOString().split('T')[0]
            : r.date?.split('T')[0] || r.date;
        return resultDate === dateStr;
      });
      trends.push({
        date: dateStr,
        value: result ? parseFloat(result.total || '0') : 0,
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return trends;
  }

  // Helper: Calculate comparison between two periods
  private async calculateComparison(
    repository: Repository<any>,
    dateField: string,
    currentStart: Date,
    currentEnd: Date,
    previousStart: Date,
    previousEnd: Date,
    additionalFilter?: (qb: SelectQueryBuilder<Listing>) => void,
  ): Promise<{ current: number; previous: number; change: number; changePercent: number }> {
    const currentQuery = repository
      .createQueryBuilder('entity')
      .where(`entity.${dateField} >= :startDate`, { startDate: currentStart })
      .andWhere(`entity.${dateField} <= :endDate`, { endDate: currentEnd });

    const previousQuery = repository
      .createQueryBuilder('entity')
      .where(`entity.${dateField} >= :startDate`, { startDate: previousStart })
      .andWhere(`entity.${dateField} <= :endDate`, { endDate: previousEnd });

    if (additionalFilter) {
      additionalFilter(currentQuery);
      additionalFilter(previousQuery);
    }

    const [current, previous] = await Promise.all([
      currentQuery.getCount(),
      previousQuery.getCount(),
    ]);

    const change = current - previous;
    const changePercent = previous > 0 ? (change / previous) * 100 : current > 0 ? 100 : 0;

    return {
      current,
      previous,
      change,
      changePercent,
    };
  }

  // Helper: Calculate financial comparison
  private async calculateFinancialComparison(
    currentStart: Date,
    currentEnd: Date,
    previousStart: Date,
    previousEnd: Date,
  ): Promise<{ current: number; previous: number; change: number; changePercent: number }> {
    const [currentResult, previousResult] = await Promise.all([
      this.transactionRepository
        .createQueryBuilder('transaction')
        .select('SUM(transaction.amount)', 'total')
        .where('transaction.createdAt >= :startDate', { startDate: currentStart })
        .andWhere('transaction.createdAt <= :endDate', { endDate: currentEnd })
        .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
        .getRawOne(),
      this.transactionRepository
        .createQueryBuilder('transaction')
        .select('SUM(transaction.amount)', 'total')
        .where('transaction.createdAt >= :startDate', { startDate: previousStart })
        .andWhere('transaction.createdAt <= :endDate', { endDate: previousEnd })
        .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
        .getRawOne(),
    ]);

    const current = parseFloat(currentResult?.total || '0');
    const previous = parseFloat(previousResult?.total || '0');
    const change = current - previous;
    const changePercent = previous > 0 ? (change / previous) * 100 : current > 0 ? 100 : 0;

    return {
      current,
      previous,
      change,
      changePercent,
    };
  }

  // Export Statistics
  async exportStatistics(format: 'csv' | 'pdf', startDate?: Date, endDate?: Date): Promise<Buffer> {
    try {
      const statistics = await this.getStatistics(startDate, endDate);

      if (format === 'csv') {
        return this.exportToCSV(statistics);
      } else if (format === 'pdf') {
        // PDF export would require a library like pdfkit or puppeteer
        // For now, return CSV as placeholder
        return this.exportToCSV(statistics);
      }

      throw new BadRequestException('Unsupported export format');
    } catch (error: unknown) {
      console.error('Error exporting statistics:', error);
      throw new BadRequestException(`Failed to export statistics: ${getErrorMessage(error)}`);
    }
  }

  // Helper: Export to CSV
  private exportToCSV(
    statistics: Record<
      string,
      {
        total?: number;
        pending?: number;
        approved?: number;
        published?: number;
        rejected?: number;
        draft?: number;
        verified?: number;
        unverified?: number;
        active?: number;
        inactive?: number;
        withPermissions?: number;
        recent30Days?: number;
      }
    >,
  ): Buffer {
    const rows: string[] = [];

    // Header
    rows.push('Category,Subcategory,Value');

    // Listings
    rows.push(`Listings,Total,${statistics.listings.total}`);
    rows.push(`Listings,Pending,${statistics.listings.pending}`);
    rows.push(`Listings,Approved,${statistics.listings.approved}`);
    rows.push(`Listings,Published,${statistics.listings.published}`);
    rows.push(`Listings,Rejected,${statistics.listings.rejected}`);
    rows.push(`Listings,Draft,${statistics.listings.draft}`);

    // Agencies
    rows.push(`Agencies,Total,${statistics.agencies.total}`);

    // Users
    rows.push(`Users,Total,${statistics.users.total}`);
    rows.push(`Users,Verified,${statistics.users.verified}`);
    rows.push(`Users,Unverified,${statistics.users.unverified}`);

    // Admin Users
    rows.push(`Admin Users,Total,${statistics.adminUsers.total}`);
    rows.push(`Admin Users,Active,${statistics.adminUsers.active}`);
    rows.push(`Admin Users,Inactive,${statistics.adminUsers.inactive}`);

    // Roles
    rows.push(`Roles,Total,${statistics.roles.total}`);
    rows.push(`Roles,With Permissions,${statistics.roles.withPermissions}`);

    // Audit Logs
    rows.push(`Audit Logs,Last 30 Days,${statistics.auditLogs.recent30Days}`);

    const csvContent = rows.join('\n');
    return Buffer.from(csvContent, 'utf-8');
  }

  // Lightweight pending count for sidebar badges
  async getPendingListingsCount(): Promise<number> {
    return this.listingsRepository.count({
      where: { status: ListingStatus.PENDING },
    });
  }

  // Enhanced Moderation Queue with Validation Results
  async getModerationQueueEnhanced(
    status?: ListingStatus,
    page: number = 1,
    limit: number = 20,
    flaggedOnly: boolean = false,
  ): Promise<any> {
    try {
      const queryBuilder = this.listingsRepository
        .createQueryBuilder('listing')
        .leftJoinAndSelect('listing.address', 'address')
        .leftJoinAndSelect('listing.media', 'media')
        .leftJoinAndSelect('listing.owner', 'owner');

      // Filter by status if provided
      if (status) {
        queryBuilder.andWhere('listing.status = :status', { status });
      }

      // Filter for flagged listings only if requested
      if (flaggedOnly) {
        queryBuilder.andWhere('listing.flaggedForReview = :flagged', { flagged: true });
      }

      // Order: flagged listings first, then by creation date (most recent first for rejected)
      queryBuilder.orderBy('listing.flaggedForReview', 'DESC');
      if (status === ListingStatus.REJECTED) {
        // For rejected listings, show most recent first
        queryBuilder.addOrderBy('listing.createdAt', 'DESC');
      } else {
        queryBuilder.addOrderBy('listing.createdAt', 'ASC');
      }

      const skip = (page - 1) * limit;
      const take = Math.min(limit, 100);

      const [listings, total] = await queryBuilder.skip(skip).take(take).getManyAndCount();

      // For each listing, get validation results and expiration info
      const enhancedListings = await Promise.all(
        listings.map(async (listing) => {
          const validations = await this.validationRepository.find({
            where: { listingId: listing.id },
            order: { validatedAt: 'DESC' },
          });

          return {
            ...listing,
            validationHistory: validations,
            expiresAt: listing.expiresAt,
            daysUntilExpiration: listing.expiresAt
              ? Math.ceil((listing.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : null,
          };
        }),
      );

      return {
        data: enhancedListings,
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
      };
    } catch (error: unknown) {
      console.error('Error in getModerationQueueEnhanced:', error);
      throw new BadRequestException(`Failed to fetch moderation queue: ${getErrorMessage(error)}`);
    }
  }

  // Moderation Statistics
  async getModerationStats(): Promise<any> {
    try {
      const totalPending = await this.listingsRepository.count({
        where: { status: ListingStatus.PENDING },
      });

      const totalRejected = await this.listingsRepository.count({
        where: { status: ListingStatus.REJECTED },
      });

      const autoRejected = await this.listingsRepository.count({
        where: { status: ListingStatus.REJECTED, autoValidated: true },
      });

      const autoRejectionRate = totalRejected > 0 ? (autoRejected / totalRejected) * 100 : 0;

      // Get average validation score
      const validationStats = await this.listingsRepository
        .createQueryBuilder('listing')
        .select('AVG(listing.validationScore)', 'avgScore')
        .where('listing.validationScore IS NOT NULL')
        .getRawOne();

      const avgValidationScore = validationStats?.avgScore
        ? parseFloat(validationStats.avgScore)
        : 0;

      const flaggedCount = await this.listingsRepository.count({
        where: { flaggedForReview: true },
      });

      return {
        totalPending,
        totalRejected,
        autoRejected,
        autoRejectionRate: Math.round(autoRejectionRate * 100) / 100,
        avgValidationScore: Math.round(avgValidationScore * 100) / 100,
        flaggedCount,
      };
    } catch (error: unknown) {
      console.error('Error in getModerationStats:', error);
      throw new BadRequestException(`Failed to fetch moderation stats: ${getErrorMessage(error)}`);
    }
  }

  // Common Rejection Reasons
  async getCommonRejectionReasons(limit: number = 10): Promise<any[]> {
    try {
      const rejections = await this.listingsRepository
        .createQueryBuilder('listing')
        .select('listing.rejectionReason', 'reason')
        .addSelect('COUNT(*)', 'count')
        .where('listing.status = :status', { status: ListingStatus.REJECTED })
        .andWhere('listing.rejectionReason IS NOT NULL')
        .groupBy('listing.rejectionReason')
        .orderBy('count', 'DESC')
        .limit(limit)
        .getRawMany();

      return rejections.map((r) => ({
        reason: r.reason,
        count: parseInt(r.count, 10),
      }));
    } catch (error: unknown) {
      console.error('Error in getCommonRejectionReasons:', error);
      throw new BadRequestException(`Failed to fetch rejection reasons: ${getErrorMessage(error)}`);
    }
  }

  // User Tier Statistics
  async getUserTierStats(): Promise<any> {
    try {
      // Query user_tiers table directly
      const tierStats = await this.adminsRepository.manager.query(`
        SELECT
          tier,
          COUNT(*) as user_count,
          SUM(total_listings_created) as total_listings,
          AVG(active_listings_count) as avg_active_listings
        FROM user_tiers
        GROUP BY tier
        ORDER BY
          CASE tier
            WHEN 'NEW' THEN 1
            WHEN 'VERIFIED' THEN 2
            WHEN 'PREMIUM' THEN 3
            WHEN 'AGENT' THEN 4
          END
      `);

      return tierStats.map(
        (stat: {
          tier: string;
          user_count?: string;
          total_listings?: string;
          avg_active_listings?: string;
        }) => ({
          tier: stat.tier,
          userCount: parseInt(stat.user_count ?? '0', 10),
          totalListings: parseInt(stat.total_listings || '0', 10),
          avgActiveListings: parseFloat(stat.avg_active_listings || '0'),
        }),
      );
    } catch (error: unknown) {
      console.error('Error in getUserTierStats:', error);
      throw new BadRequestException(`Failed to fetch user tier stats: ${getErrorMessage(error)}`);
    }
  }

  // Revenue Statistics
  async getRevenueStats(startDate: Date, endDate: Date): Promise<any> {
    try {
      const transactions = await this.transactionRepository
        .createQueryBuilder('transaction')
        .where('transaction.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .andWhere('transaction.status = :status', { status: 'completed' })
        .getMany();

      const totalRevenue = transactions.reduce(
        (sum, t) => sum + parseFloat(t.amount.toString()),
        0,
      );

      // Group by promotion type
      const byType = transactions.reduce(
        (acc: Record<string, { count: number; revenue: number }>, t) => {
          const type = (t.type as string) || 'other';
          if (!acc[type]) {
            acc[type] = { count: 0, revenue: 0 };
          }
          acc[type].count += 1;
          acc[type].revenue += parseFloat(t.amount.toString());
          return acc;
        },
        {} as Record<string, { count: number; revenue: number }>,
      );

      // Group by date
      const byDate = transactions.reduce(
        (acc: Record<string, { count: number; revenue: number }>, t) => {
          const date = t.createdAt.toISOString().split('T')[0];
          if (!acc[date]) {
            acc[date] = { count: 0, revenue: 0 };
          }
          acc[date].count += 1;
          acc[date].revenue += parseFloat(t.amount.toString());
          return acc;
        },
        {} as Record<string, { count: number; revenue: number }>,
      );

      return {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalTransactions: transactions.length,
        byType: Object.entries(byType).map(([type, data]) => ({
          type,
          count: data.count,
          revenue: Math.round(data.revenue * 100) / 100,
        })),
        byDate: Object.entries(byDate)
          .map(([date, data]) => ({
            date,
            count: data.count,
            revenue: Math.round(data.revenue * 100) / 100,
          }))
          .sort((a, b) => a.date.localeCompare(b.date)),
      };
    } catch (error: unknown) {
      console.error('Error in getRevenueStats:', error);
      throw new BadRequestException(`Failed to fetch revenue stats: ${getErrorMessage(error)}`);
    }
  }

  async upgradeUserTier(userId: string, newTier: string, adminId: string): Promise<any> {
    try {
      // Validate tier
      const validTiers = ['new', 'verified', 'premium', 'agent'];
      if (!validTiers.includes(newTier.toLowerCase())) {
        throw new BadRequestException('Invalid tier value');
      }

      // Find and update the customer
      const customer = await this.customersRepository.findOne({ where: { id: userId } });
      if (!customer) {
        throw new NotFoundException('User not found');
      }

      customer.tier = newTier;
      await this.customersRepository.save(customer);

      // Log the action
      await this.logAction(adminId, 'user.tier_upgraded', 'user', userId, {
        newTier,
        previousTier: customer.tier,
      });

      return {
        success: true,
        message: `User tier upgraded to ${newTier}`,
      };
    } catch (error: unknown) {
      console.error('Error upgrading user tier:', error);
      throw new BadRequestException(getErrorMessage(error));
    }
  }

  /**
   * BINA.AZ STYLE: Trust/untrust user for auto-moderation
   *
   * When trusted:
   * - User's listings will be auto-approved after passing validation
   * - No manual admin review required
   *
   * When untrusted:
   * - User's listings will always require manual admin approval
   * - Even if validation passes, listing goes to PENDING status
   */
  async setUserTrustStatus(
    userId: string,
    isTrusted: boolean,
    adminId: string,
  ): Promise<{ success: boolean; message: string; user: Customer }> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer) {
      throw new NotFoundException('User not found');
    }

    const previousTrustStatus =
      (customer as { isTrustedForAutoModeration?: boolean }).isTrustedForAutoModeration || false;

    // Update trust status
    (customer as { isTrustedForAutoModeration?: boolean }).isTrustedForAutoModeration = isTrusted;

    if (isTrusted) {
      (customer as { trustedAt?: Date; trustedByAdminId?: string }).trustedAt = new Date();
      (customer as { trustedAt?: Date; trustedByAdminId?: string }).trustedByAdminId = adminId;
    } else {
      // Keep trustedAt and trustedByAdminId for audit purposes
    }

    await this.customersRepository.save(customer);

    // Log the action
    await this.logAction(adminId, isTrusted ? 'user.trusted' : 'user.untrusted', 'user', userId, {
      isTrusted,
      previousTrustStatus,
      userMobile: customer.mobileNumber,
      userType: customer.userType,
    });

    console.log(
      `✅ [AdminService] User ${userId} trust status changed: ${previousTrustStatus} → ${isTrusted} by admin ${adminId}`,
    );

    const message = isTrusted
      ? 'İstifadəçi etibarlı olaraq təyin edildi. Elanları avtomatik təsdiqlənəcək.'
      : 'İstifadəçinin etibarlı statusu ləğv edildi. Elanları manual təsdiq tələb edəcək.';

    return {
      success: true,
      message,
      user: customer,
    };
  }

  /**
   * Get user trust status
   */
  async getUserTrustStatus(userId: string): Promise<{
    isTrusted: boolean;
    trustedAt?: Date;
    trustedByAdminId?: string;
  }> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer) {
      throw new NotFoundException('User not found');
    }

    return {
      isTrusted:
        (customer as { isTrustedForAutoModeration?: boolean }).isTrustedForAutoModeration || false,
      trustedAt: (customer as { trustedAt?: Date }).trustedAt,
      trustedByAdminId: (customer as { trustedByAdminId?: string }).trustedByAdminId,
    };
  }
}
