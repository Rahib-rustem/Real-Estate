import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Agency,
  AgencyMember,
  Customer,
  AgencyJoinRequest,
  JoinRequestStatus,
  JoinRequestType,
  AuditModule as AuditModuleEnum,
  AuditAction,
  ActorType,
  EntityStatus,
} from '@apartments/database';
import { ListingStatus } from '@apartments/shared';
import { AuditLogService } from '../audit/audit-log.service';
import { CustomerNotificationService } from '../notifications/customer-notification.service';
import { NotificationService } from '../notifications/notification.service';
import { Request } from 'express';

import { getErrorMessage } from '../common/types/errors.types';
export interface CreateAgencyDto {
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
}

export interface UpdateAgencyDto {
  name?: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
  isActive?: boolean;
}

@Injectable()
export class AgenciesService {
  constructor(
    @InjectRepository(Agency)
    private agenciesRepository: Repository<Agency>,
    @InjectRepository(AgencyMember)
    private agencyMembersRepository: Repository<AgencyMember>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(AgencyJoinRequest)
    private joinRequestsRepository: Repository<AgencyJoinRequest>,
    private readonly auditLogService: AuditLogService,
    private readonly notificationService: CustomerNotificationService,
    private readonly emailNotificationService: NotificationService,
  ) {}

  async create(dto: CreateAgencyDto, adminUserId?: string, request?: Request): Promise<Agency> {
    const agency = this.agenciesRepository.create(dto);
    const savedAgency = await this.agenciesRepository.save(agency);

    // Log audit entry
    if (adminUserId) {
      try {
        await this.auditLogService.logCreate(
          AuditModuleEnum.AGENCIES,
          ActorType.ADMIN,
          adminUserId,
          'agency',
          savedAgency.id,
          {
            name: savedAgency.name,
            description: savedAgency.description,
            isActive: savedAgency.isActive,
          },
          {
            entityName: savedAgency.name,
            request,
          },
        );
      } catch (error) {
        console.error('❌ Error logging agency creation to audit log:', error);
      }
    }

    return savedAgency;
  }

  async findAll(includeInactive = false, page = 1, limit = 12, search?: string) {
    // Use raw SQL query to completely avoid TypeORM metadata cache issues with slug column
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (!includeInactive) {
      conditions.push('a.is_active = true');
    }

    if (search) {
      conditions.push(`a.name ILIKE $${paramIndex}`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const countResult = await this.agenciesRepository.manager.query(
      `SELECT COUNT(*) as count FROM agencies a ${whereClause}`,
      params,
    );
    const total = parseInt(countResult[0].count, 10);

    const agenciesData = await this.agenciesRepository.manager.query(`
      SELECT
        a.id,
        a.name,
        a.description,
        a.logo_url as "logoUrl",
        a.banner_url as "bannerUrl",
        a.address,
        a.working_hours as "workingHours",
        a.is_active as "isActive",
        a.owner_id as "ownerId",
        a.entity_status as "entityStatus",
        a.created_at as "createdAt",
        a.updated_at as "updatedAt"
      FROM agencies a
      ${whereClause}
      ORDER BY a.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `, [...params, limit, offset]);

    // Load members separately using raw query to avoid slug issue
    const agencyIds = (agenciesData as { id: string }[]).map((a) => a.id);
    let membersData: {
      agencyId?: string;
      id: string;
      customerId?: string;
      isActive?: boolean;
      customer_id?: string;
      customer_mobileNumber?: string;
      customer_isVerified?: boolean;
      customer_profileData?: unknown;
      customer_userType?: string;
    }[] = [];
    if (agencyIds.length > 0) {
      membersData = await this.agenciesRepository.manager.query(
        `
        SELECT 
          m.id,
          m.agency_id as "agencyId",
          m.customer_id as "customerId",
          m.is_active as "isActive",
          c.id as "customer_id",
          c.mobile_number as "customer_mobileNumber",
          c.is_verified as "customer_isVerified",
          c.profile_data as "customer_profileData",
          c.user_type as "customer_userType"
        FROM agency_members m
        LEFT JOIN customers c ON m.customer_id = c.id
        WHERE m.agency_id = ANY($1) AND m.is_active = true
      `,
        [agencyIds],
      );
    }

    // Map data to Agency entities manually
    const result: Agency[] = (agenciesData as Record<string, unknown>[]).map((agencyRow) => {
      const agencyData = {
        id: agencyRow.id,
        name: agencyRow.name,
        description: agencyRow.description,
        logoUrl: agencyRow.logoUrl,
        bannerUrl: agencyRow.bannerUrl,
        address: agencyRow.address,
        workingHours: agencyRow.workingHours,
        isActive: agencyRow.isActive,
        ownerId: agencyRow.ownerId,
        entityStatus: agencyRow.entityStatus,
        createdAt: agencyRow.createdAt,
        updatedAt: agencyRow.updatedAt,
        members: membersData
          .filter((m) => m.agencyId === agencyRow.id)
          .map((m) => ({
            id: m.id,
            agencyId: m.agencyId,
            customerId: m.customerId,
            isActive: m.isActive,
            customer: m.customer_id
              ? {
                  id: m.customer_id,
                  mobileNumber: m.customer_mobileNumber,
                  isVerified: m.customer_isVerified,
                  profileData: m.customer_profileData,
                  userType: m.customer_userType,
                }
              : null,
          })),
      };
      return this.agenciesRepository.create(agencyData as import('typeorm').DeepPartial<Agency>);
    });

    return {
      data: result,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<Agency | null> {
    // Use raw SQL query to avoid TypeORM metadata cache issues with slug column
    const agencyData = await this.agenciesRepository.manager.query(
      `
      SELECT
        a.id,
        a.name,
        a.description,
        a.logo_url as "logoUrl",
        a.banner_url as "bannerUrl",
        a.address,
        a.working_hours as "workingHours",
        a.is_active as "isActive",
        a.owner_id as "ownerId",
        a.entity_status as "entityStatus",
        a.created_at as "createdAt",
        a.updated_at as "updatedAt"
      FROM agencies a
      WHERE a.id = $1
    `,
      [id],
    );

    if (agencyData.length === 0) {
      return null;
    }

    const agencyRow = agencyData[0];

    // Load members separately using raw query to avoid slug issue
    const membersData = await this.agenciesRepository.manager.query(
      `
      SELECT
        m.id,
        m.agency_id as "agencyId",
        m.customer_id as "customerId",
        m.is_active as "isActive",
        c.id as "customer_id",
        c.mobile_number as "customer_mobileNumber",
        c.is_verified as "customer_isVerified",
        c.profile_data as "customer_profileData",
        c.user_type as "customer_userType"
      FROM agency_members m
      LEFT JOIN customers c ON m.customer_id = c.id
      WHERE m.agency_id = $1 AND m.is_active = true
    `,
      [id],
    );

    // Map data to Agency entity manually
    const agency = this.agenciesRepository.create({
      id: agencyRow.id,
      name: agencyRow.name,
      description: agencyRow.description,
      logoUrl: agencyRow.logoUrl,
      bannerUrl: agencyRow.bannerUrl,
      address: agencyRow.address,
      workingHours: agencyRow.workingHours,
      isActive: agencyRow.isActive,
      ownerId: agencyRow.ownerId,
      entityStatus: agencyRow.entityStatus,
      createdAt: agencyRow.createdAt,
      updatedAt: agencyRow.updatedAt,
      members: membersData.map((m) => ({
        id: m.id,
        agencyId: m.agencyId,
        customerId: m.customerId,
        isActive: m.isActive,
        customer: m.customer_id
          ? {
              id: m.customer_id,
              mobileNumber: m.customer_mobileNumber,
              isVerified: m.customer_isVerified,
              profileData: m.customer_profileData,
              userType: m.customer_userType,
            }
          : null,
      })),
    });

    return agency;
  }

  async update(
    id: string,
    dto: UpdateAgencyDto,
    adminUserId?: string,
    request?: Request,
  ): Promise<Agency> {
    const agency = await this.findOne(id);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    // Track changes for audit log
    const before = {
      name: agency.name,
      description: agency.description,
      logoUrl: agency.logoUrl,
      bannerUrl: agency.bannerUrl,
      address: agency.address,
      workingHours: agency.workingHours,
      isActive: agency.isActive,
    };

    Object.assign(agency, dto);

    // Keep entityStatus unchanged on admin save.
    // Admin explicitly sends to owner for review via setEntityStatus.

    const updatedAgency = await this.agenciesRepository.save(agency);

    // Log audit entry
    if (adminUserId) {
      try {
        const after = {
          name: updatedAgency.name,
          description: updatedAgency.description,
          logoUrl: updatedAgency.logoUrl,
          bannerUrl: updatedAgency.bannerUrl,
          address: updatedAgency.address,
          workingHours: updatedAgency.workingHours,
          isActive: updatedAgency.isActive,
        };

        // Determine which fields changed
        const changedFields: string[] = [];
        Object.keys(dto).forEach((key) => {
          if (before[key as keyof typeof before] !== after[key as keyof typeof after]) {
            changedFields.push(key);
          }
        });

        await this.auditLogService.logUpdate(
          AuditModuleEnum.AGENCIES,
          ActorType.ADMIN,
          adminUserId,
          'agency',
          updatedAgency.id,
          before,
          after,
          {
            entityName: updatedAgency.name,
            request,
          },
        );
      } catch (error) {
        console.error('❌ Error logging agency update to audit log:', error);
      }
    }

    return updatedAgency;
  }

  async delete(id: string, adminUserId?: string, request?: Request): Promise<void> {
    const agency = await this.findOne(id);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    // Log audit entry before deletion
    if (adminUserId) {
      try {
        await this.auditLogService.logDelete(
          AuditModuleEnum.AGENCIES,
          ActorType.ADMIN,
          adminUserId,
          'agency',
          agency.id,
          {
            name: agency.name,
            description: agency.description,
            isActive: agency.isActive,
          },
          {
            entityName: agency.name,
            request,
          },
        );
      } catch (error) {
        console.error('❌ Error logging agency deletion to audit log:', error);
      }
    }

    await this.agenciesRepository.remove(agency);
  }

  async addMember(agencyId: string, customerId: string): Promise<AgencyMember> {
    const agency = await this.findOne(agencyId);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    const customer = await this.customersRepository.findOne({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Auto-upgrade user to 'agent' type when added to an agency
    if (customer.userType !== 'agent') {
      console.log(
        `[AgenciesService] Upgrading user ${customer.mobileNumber} from '${customer.userType}' to 'agent' (direct add)`,
      );
      customer.userType = 'agent';
      await this.customersRepository.save(customer);
    }

    // Check if already a member
    const existingMember = await this.agencyMembersRepository.findOne({
      where: { agencyId, customerId },
    });

    if (existingMember) {
      if (existingMember.isActive) {
        throw new BadRequestException('Customer is already a member of this agency');
      }
      // Reactivate if previously inactive
      existingMember.isActive = true;
      return this.agencyMembersRepository.save(existingMember);
    }

    const member = this.agencyMembersRepository.create({
      agencyId,
      customerId,
      isActive: true,
    });

    console.log(
      `[AgenciesService] User ${customer.mobileNumber} added directly to agency ${agency.name}`,
    );

    return this.agencyMembersRepository.save(member);
  }

  async removeMember(agencyId: string, customerId: string): Promise<void> {
    const member = await this.agencyMembersRepository.findOne({
      where: { agencyId, customerId },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    // Soft delete by setting isActive to false
    member.isActive = false;
    await this.agencyMembersRepository.save(member);
  }

  async getAgencyMembers(agencyId: string): Promise<AgencyMember[]> {
    return this.agencyMembersRepository.find({
      where: { agencyId, isActive: true },
      relations: ['customer'],
    });
  }

  /**
   * Get all active members from all active agencies in a single query
   * Optimized for performance to avoid N+1 queries
   */
  async getAllActiveAgencyMembers(): Promise<string[]> {
    const members = await this.agencyMembersRepository
      .createQueryBuilder('member')
      .innerJoin('member.agency', 'agency', 'agency.isActive = :isActive', { isActive: true })
      .where('member.isActive = :isActive', { isActive: true })
      .select('member.customerId', 'customerId')
      .getRawMany();

    return members.map((m) => m.customerId);
  }

  async getCustomerAgency(customerId: string): Promise<Agency | null> {
    try {
      const member = await this.agencyMembersRepository
        .createQueryBuilder('member')
        .leftJoinAndSelect('member.agency', 'agency')
        .select([
          'member.id',
          'member.agencyId',
          'member.customerId',
          'member.isActive',
          'agency.id',
          'agency.name',
          'agency.description',
          'agency.logoUrl',
          'agency.bannerUrl',
          'agency.address',
          'agency.workingHours',
          'agency.isActive',
        ])
        .where('member.customerId = :customerId', { customerId })
        .andWhere('member.isActive = :isActive', { isActive: true })
        .getOne();

      if (!member || !member.agency) {
        console.log(
          '[AgenciesService] No active agency membership found for customer:',
          customerId,
        );
        return null;
      }

      console.log(
        '[AgenciesService] Found agency for customer:',
        customerId,
        'Agency:',
        member.agency.name,
        'Active:',
        member.agency.isActive,
      );
      return member.agency;
    } catch (error) {
      console.error('[AgenciesService] Error fetching customer agency:', customerId, error);
      return null;
    }
  }

  async getAgentUsers(includeJoined = false): Promise<Customer[]> {
    const query = this.customersRepository
      .createQueryBuilder('customer')
      .where('customer.user_type = :userType', { userType: 'agent' });

    if (!includeJoined) {
      // Only return agents who haven't joined any agency
      query
        .leftJoin('customer.agencyMemberships', 'membership')
        .andWhere('membership.id IS NULL OR membership.is_active = false');
    }

    return query.getMany();
  }

  // Search users by mobile number (for agencies to find and send join requests)
  // Now searches ANY user, not just agents - user will become agent when they approve
  async searchAgentsByMobile(mobileNumber: string): Promise<Customer | null> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const customer = await this.customersRepository.findOne({
      where: { mobileNumber: normalizedMobile },
    });
    return customer;
  }

  // Send join request from agency to any user
  // User will become agent when they approve the request
  async sendJoinRequest(
    agencyId: string,
    customerId: string,
    message?: string,
  ): Promise<AgencyJoinRequest> {
    const agency = await this.findOne(agencyId);
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    const customer = await this.customersRepository.findOne({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // No longer require user to be agent - they will become agent when they approve
    // This allows admin to send requests to any user

    // Check if already a member
    const existingMember = await this.agencyMembersRepository.findOne({
      where: { agencyId, customerId, isActive: true },
    });
    if (existingMember) {
      throw new BadRequestException('Customer is already a member of this agency');
    }

    // Check if there's already a pending request
    const existingRequest = await this.joinRequestsRepository.findOne({
      where: { agencyId, customerId, status: JoinRequestStatus.PENDING },
    });
    if (existingRequest) {
      throw new BadRequestException('A pending join request already exists');
    }

    const request = this.joinRequestsRepository.create({
      agencyId,
      customerId,
      status: JoinRequestStatus.PENDING,
      requestType: JoinRequestType.INVITATION,
      message,
    });

    console.log(
      `[AgenciesService] Join request (invitation) sent to user ${customer.mobileNumber} (userType: ${customer.userType}) for agency ${agency.name}`,
    );

    const savedRequest = await this.joinRequestsRepository.save(request);

    // Send email notification about join request to the invited user
    try {
      const email = customer.profileData?.email;
      if (email) {
        await this.emailNotificationService.sendAgencyJoinRequestNotification(
          email,
          agency?.name || 'Agentlik',
          'Agentlik administratoru',
          message,
        );
      }
    } catch (error: unknown) {
      console.error('[AgenciesService] Error sending join request email:', getErrorMessage(error));
    }

    return savedRequest;
  }

  // Get invitations sent to an agent (INVITATION type only)
  async getAgentJoinRequests(customerId: string): Promise<AgencyJoinRequest[]> {
    console.log('[AgenciesService] getAgentJoinRequests called for customerId:', customerId);

    const requests = await this.joinRequestsRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.agency', 'agency')
      .where('request.customerId = :customerId', { customerId })
      .andWhere('request.status = :status', { status: JoinRequestStatus.PENDING })
      .andWhere('request.requestType = :requestType', { requestType: JoinRequestType.INVITATION })
      .orderBy('request.createdAt', 'DESC')
      .getMany();

    console.log(
      '[AgenciesService] Found',
      requests.length,
      'pending invitations for customer',
      customerId,
    );
    return requests;
  }

  // Approve join request (user approves agency's request and becomes agent)
  async approveJoinRequest(requestId: string, customerId: string): Promise<AgencyMember> {
    const request = await this.joinRequestsRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.agency', 'agency')
      .where('request.id = :requestId', { requestId })
      .andWhere('request.customerId = :customerId', { customerId })
      .getOne();

    if (!request) {
      throw new NotFoundException('Join request not found');
    }

    if (request.status !== JoinRequestStatus.PENDING) {
      throw new BadRequestException('Join request is no longer pending');
    }

    // Get customer and upgrade to agent if not already
    const customer = await this.customersRepository.findOne({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Auto-upgrade user to 'agent' type when they approve joining an agency
    if (customer.userType !== 'agent') {
      console.log(
        `[AgenciesService] Upgrading user ${customer.mobileNumber} from '${customer.userType}' to 'agent'`,
      );
      customer.userType = 'agent';
      await this.customersRepository.save(customer);
    }

    // Update request status
    request.status = JoinRequestStatus.APPROVED;
    await this.joinRequestsRepository.save(request);

    // Create agency membership
    const member = this.agencyMembersRepository.create({
      agencyId: request.agencyId,
      customerId: request.customerId,
      isActive: true,
    });

    console.log(
      `[AgenciesService] User ${customer.mobileNumber} joined agency ${request.agency?.name || request.agencyId}`,
    );

    const savedMember = await this.agencyMembersRepository.save(member);

    // Notify the agency owner that user accepted the invitation
    try {
      if (request.agency?.ownerId) {
        const userName = customer.profileData?.firstName
          ? `${customer.profileData.firstName} ${customer.profileData.lastName || ''}`.trim()
          : '';
        await this.notificationService.notifyAgencyInvitationAccepted(
          request.agency.ownerId,
          request.agency.name,
          userName,
          customer.mobileNumber,
        );
      }
    } catch (error) {
      console.error('[AgenciesService] Error sending invitation accepted notification:', error);
    }

    return savedMember;
  }

  // Reject join request (user rejects agency's invitation)
  async rejectJoinRequest(requestId: string, customerId: string): Promise<void> {
    const request = await this.joinRequestsRepository.findOne({
      where: { id: requestId, customerId },
      relations: ['agency'],
    });

    if (!request) {
      throw new NotFoundException('Join request not found');
    }

    if (request.status !== JoinRequestStatus.PENDING) {
      throw new BadRequestException('Join request is no longer pending');
    }

    request.status = JoinRequestStatus.REJECTED;
    await this.joinRequestsRepository.save(request);

    // Notify the agency owner that user rejected the invitation
    try {
      if (request.agency?.ownerId) {
        const customer = await this.customersRepository.findOne({ where: { id: customerId } });
        const userName =
          (customer?.profileData?.firstName
            ? `${customer.profileData.firstName} ${customer.profileData.lastName || ''}`.trim()
            : '') || '';
        await this.notificationService.notifyAgencyInvitationRejected(
          request.agency.ownerId,
          request.agency.name,
          userName,
          customer?.mobileNumber || '',
        );
      }
    } catch (error) {
      console.error('[AgenciesService] Error sending invitation rejected notification:', error);
    }
  }

  // Get pending join requests for an agency
  async getAgencyPendingRequests(agencyId: string): Promise<AgencyJoinRequest[]> {
    return this.joinRequestsRepository.find({
      where: { agencyId, status: JoinRequestStatus.PENDING },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get top agencies by active listing count for homepage
   */
  async getTopAgencies(limit: number = 12): Promise<
    {
      id: string;
      name: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
      address?: string;
      workingHours?: string;
      isActive?: boolean;
      listingCount: number;
      memberCount: number;
    }[]
  > {
    // Get top agencies with listing count using raw SQL
    const topAgencies = await this.agenciesRepository.manager.query(
      `
      SELECT
        a.id,
        a.name,
        a.description,
        a.logo_url as "logoUrl",
        a.banner_url as "bannerUrl",
        a.address,
        a.working_hours as "workingHours",
        a.is_active as "isActive",
        COUNT(DISTINCT l.id) as "listingCount",
        COUNT(DISTINCT m.customer_id) as "memberCount"
      FROM agencies a
      LEFT JOIN agency_members m ON a.id = m.agency_id AND m.is_active = true
      LEFT JOIN listings l ON m.customer_id = l.owner_id AND l.status = 'published'
      WHERE a.is_active = true
      GROUP BY a.id, a.name, a.description, a.logo_url, a.banner_url, a.address, a.working_hours, a.is_active
      HAVING COUNT(DISTINCT l.id) > 0
      ORDER BY "listingCount" DESC, a.created_at DESC
      LIMIT $1
    `,
      [limit],
    );

    return (
      topAgencies as {
        id: string;
        name: string;
        description?: string;
        logoUrl?: string;
        bannerUrl?: string;
        address?: string;
        workingHours?: string;
        isActive?: boolean;
        listingCount: string;
        memberCount: string;
      }[]
    ).map((agency) => ({
      id: agency.id,
      name: agency.name,
      description: agency.description,
      logoUrl: agency.logoUrl,
      bannerUrl: agency.bannerUrl,
      address: agency.address,
      workingHours: agency.workingHours,
      isActive: agency.isActive,
      listingCount: parseInt(agency.listingCount, 10),
      memberCount: parseInt(agency.memberCount, 10),
    }));
  }

  async getAgencyTrialInfo(agencyId: string): Promise<{
    trialActive: boolean;
    trialExpired: boolean;
    trialStarted: boolean;
    trialStartAt?: Date;
    trialEndAt?: Date;
    trialListingQuota?: number;
    trialListingUsed?: number;
  } | null> {
    const agency = await this.agenciesRepository.findOne({ where: { id: agencyId } });
    if (!agency) return null;

    const now = new Date();
    const hasTrial = !!agency.trialStartAt && !!agency.trialEndAt;
    if (!hasTrial) {
      return {
        trialActive: false,
        trialExpired: false,
        trialStarted: false,
      };
    }

    const expired = agency.trialEndAt!.getTime() < now.getTime();
    const trialListingUsed = Number(
      (agency as Agency & { trialListingUsed?: number }).trialListingUsed ?? 0,
    );
    return {
      trialActive: !expired && agency.trialIsActive === true,
      trialExpired: expired,
      trialStarted: true,
      trialStartAt: agency.trialStartAt || undefined,
      trialEndAt: agency.trialEndAt || undefined,
      trialListingQuota: agency.trialListingQuota || undefined,
      trialListingUsed,
    };
  }

  /** Increment trial listing slots consumed (never decremented when listing is deleted). */
  async incrementTrialListingUsed(agencyId: string): Promise<void> {
    await this.agenciesRepository.increment({ id: agencyId }, 'trialListingUsed', 1);
  }

  async getAgencyActiveListingCount(agencyId: string): Promise<number> {
    const statuses = [
      ListingStatus.PENDING,
      ListingStatus.APPROVED,
      ListingStatus.PUBLISHED,
      ListingStatus.PAYMENT_PENDING,
    ];
    const rows = await this.agenciesRepository.manager.query(
      `
      SELECT COUNT(DISTINCT l.id) as "listingCount"
      FROM agency_members m
      LEFT JOIN listings l ON m.customer_id = l.owner_id AND l.status = ANY($2)
      WHERE m.agency_id = $1 AND m.is_active = true
    `,
      [agencyId, statuses],
    );
    const count = rows?.[0]?.listingCount;
    return Number.isFinite(Number(count)) ? Number(count) : 0;
  }

  // ============================================
  // AGENCY OWNER MEMBER MANAGEMENT
  // ============================================

  /**
   * Get agency where user is the owner
   */
  async getAgencyByOwner(ownerId: string): Promise<Agency | null> {
    const agencyData = await this.agenciesRepository.manager.query(
      `
      SELECT
        a.id,
        a.name,
        a.description,
        a.logo_url as "logoUrl",
        a.banner_url as "bannerUrl",
        a.address,
        a.working_hours as "workingHours",
        a.is_active as "isActive",
        a.owner_id as "ownerId",
        a.entity_status as "entityStatus",
        a.created_at as "createdAt",
        a.updated_at as "updatedAt"
      FROM agencies a
      WHERE a.owner_id = $1 AND a.is_active = true
    `,
      [ownerId],
    );

    if (agencyData.length === 0) {
      return null;
    }

    const agencyRow = agencyData[0];
    return this.agenciesRepository.create({
      id: agencyRow.id,
      name: agencyRow.name,
      description: agencyRow.description,
      logoUrl: agencyRow.logoUrl,
      bannerUrl: agencyRow.bannerUrl,
      address: agencyRow.address,
      workingHours: agencyRow.workingHours,
      isActive: agencyRow.isActive,
      ownerId: agencyRow.ownerId,
      entityStatus: agencyRow.entityStatus,
      createdAt: agencyRow.createdAt,
      updatedAt: agencyRow.updatedAt,
    });
  }

  /**
   * Owner invites a user by phone number
   */
  async inviteUserByPhone(
    agencyId: string,
    mobileNumber: string,
    message?: string,
  ): Promise<AgencyJoinRequest> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');

    // Find user by phone
    const customer = await this.customersRepository.findOne({
      where: { mobileNumber: normalizedMobile },
    });

    if (!customer) {
      throw new NotFoundException('Bu nömrə ilə istifadəçi tapılmadı');
    }

    // Check if already a member
    const existingMember = await this.agencyMembersRepository.findOne({
      where: { agencyId, customerId: customer.id, isActive: true },
    });
    if (existingMember) {
      throw new BadRequestException('Bu istifadəçi artıq agentliyin üzvüdür');
    }

    // Check if there's already a pending invitation
    const existingInvitation = await this.joinRequestsRepository.findOne({
      where: {
        agencyId,
        customerId: customer.id,
        status: JoinRequestStatus.PENDING,
        requestType: JoinRequestType.INVITATION,
      },
    });
    if (existingInvitation) {
      throw new BadRequestException('Bu istifadəçiyə artıq dəvət göndərilib');
    }

    const agency = await this.findOne(agencyId);
    const request = this.joinRequestsRepository.create({
      agencyId,
      customerId: customer.id,
      status: JoinRequestStatus.PENDING,
      requestType: JoinRequestType.INVITATION,
      message,
    });

    const savedRequest = await this.joinRequestsRepository.save(request);

    console.log(
      `[AgenciesService] Owner invitation sent to user ${customer.mobileNumber} for agency ${agency?.name}`,
    );

    // Send notification to the invited user
    try {
      await this.notificationService.notifyAgencyInvitationReceived(
        customer.id,
        agency?.name || 'Agentlik',
        message,
      );
    } catch (error) {
      console.error('[AgenciesService] Error sending invitation notification:', error);
    }

    return savedRequest;
  }

  /**
   * Remove member by member ID
   */
  async removeMemberByMemberId(agencyId: string, memberId: string): Promise<void> {
    const member = await this.agencyMembersRepository.findOne({
      where: { id: memberId, agencyId },
      relations: ['customer'],
    });

    if (!member) {
      throw new NotFoundException('Üzv tapılmadı');
    }

    member.isActive = false;
    await this.agencyMembersRepository.save(member);

    // Notify the removed member
    try {
      const agency = await this.findOne(agencyId);
      await this.notificationService.notifyAgencyMemberRemoved(
        member.customerId,
        agency?.name || 'Agentlik',
      );
    } catch (error) {
      console.error('[AgenciesService] Error sending member removed notification:', error);
    }
  }

  /**
   * Get pending invitations sent by agency (INVITATION type)
   */
  async getAgencyPendingInvitations(agencyId: string): Promise<AgencyJoinRequest[]> {
    return this.joinRequestsRepository.find({
      where: {
        agencyId,
        status: JoinRequestStatus.PENDING,
        requestType: JoinRequestType.INVITATION,
      },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Cancel an invitation
   */
  async cancelInvitation(agencyId: string, inviteId: string): Promise<void> {
    const invitation = await this.joinRequestsRepository.findOne({
      where: {
        id: inviteId,
        agencyId,
        requestType: JoinRequestType.INVITATION,
        status: JoinRequestStatus.PENDING,
      },
    });

    if (!invitation) {
      throw new NotFoundException('Dəvət tapılmadı');
    }

    invitation.status = JoinRequestStatus.CANCELLED;
    await this.joinRequestsRepository.save(invitation);
  }

  /**
   * Get join requests from users wanting to join agency (REQUEST type)
   */
  async getAgencyJoinRequests(agencyId: string): Promise<AgencyJoinRequest[]> {
    return this.joinRequestsRepository.find({
      where: {
        agencyId,
        status: JoinRequestStatus.PENDING,
        requestType: JoinRequestType.REQUEST,
      },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Owner approves user's join request
   */
  async approveUserJoinRequest(agencyId: string, requestId: string): Promise<AgencyMember> {
    const request = await this.joinRequestsRepository.findOne({
      where: {
        id: requestId,
        agencyId,
        requestType: JoinRequestType.REQUEST,
        status: JoinRequestStatus.PENDING,
      },
      relations: ['customer'],
    });

    if (!request) {
      throw new NotFoundException('Müraciət tapılmadı');
    }

    // Auto-upgrade user to 'agent' type
    const customer = request.customer;
    if (customer && customer.userType !== 'agent') {
      console.log(
        `[AgenciesService] Upgrading user ${customer.mobileNumber} from '${customer.userType}' to 'agent' (join request approved by owner)`,
      );
      customer.userType = 'agent';
      await this.customersRepository.save(customer);
    }

    // Update request status
    request.status = JoinRequestStatus.APPROVED;
    await this.joinRequestsRepository.save(request);

    // Create agency membership
    const member = this.agencyMembersRepository.create({
      agencyId: request.agencyId,
      customerId: request.customerId,
      isActive: true,
    });

    const agency = await this.findOne(agencyId);
    console.log(
      `[AgenciesService] User ${customer?.mobileNumber} joined agency ${agency?.name} (request approved by owner)`,
    );

    const savedMember = await this.agencyMembersRepository.save(member);

    // Notify the user that their request was approved (in-app)
    try {
      await this.notificationService.notifyAgencyJoinRequestApproved(
        request.customerId,
        agency?.name || 'Agentlik',
      );

      // Send email to the approved user
      if (customer?.profileData?.email) {
        await this.emailNotificationService.sendAgencyJoinResultNotification(
          customer.profileData.email,
          agency?.name || 'Agentlik',
          true,
        );
      }
    } catch (error) {
      console.error('[AgenciesService] Error sending join request approved notification:', error);
    }

    return savedMember;
  }

  /**
   * Owner rejects user's join request
   */
  async rejectUserJoinRequest(agencyId: string, requestId: string): Promise<void> {
    const request = await this.joinRequestsRepository.findOne({
      where: {
        id: requestId,
        agencyId,
        requestType: JoinRequestType.REQUEST,
        status: JoinRequestStatus.PENDING,
      },
    });

    if (!request) {
      throw new NotFoundException('Müraciət tapılmadı');
    }

    request.status = JoinRequestStatus.REJECTED;
    await this.joinRequestsRepository.save(request);

    // Notify the user that their request was rejected (in-app + email)
    try {
      const agency = await this.findOne(agencyId);
      await this.notificationService.notifyAgencyJoinRequestRejected(
        request.customerId,
        agency?.name || 'Agentlik',
      );

      // Send email to the rejected user
      const customer = await this.customersRepository.findOne({
        where: { id: request.customerId },
      });
      if (customer?.profileData?.email) {
        await this.emailNotificationService.sendAgencyJoinResultNotification(
          customer.profileData.email,
          agency?.name || 'Agentlik',
          false,
        );
      }
    } catch (error) {
      console.error('[AgenciesService] Error sending join request rejected notification:', error);
    }
  }

  // ============================================
  // USER AGENCY REQUEST MANAGEMENT
  // ============================================

  /**
   * Get agencies available for user to join
   */
  async getAvailableAgenciesForUser(
    userId: string,
    search?: string,
  ): Promise<
    {
      id: string;
      name: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
      address?: string;
      memberCount: number;
      hasPendingRequest: boolean;
      isCurrentAgency: boolean;
    }[]
  > {
    // Check if user is already a member of an agency
    const existingMembership = await this.agencyMembersRepository.findOne({
      where: { customerId: userId, isActive: true },
    });

    let query = `
      SELECT
        a.id,
        a.name,
        a.description,
        a.logo_url as "logoUrl",
        a.banner_url as "bannerUrl",
        a.address,
        COUNT(DISTINCT m.customer_id) as "memberCount"
      FROM agencies a
      LEFT JOIN agency_members m ON a.id = m.agency_id AND m.is_active = true
      WHERE a.is_active = true
        AND a.entity_status = 'published'
    `;

    const params: (string | number)[] = [];

    if (search) {
      params.push(`%${search}%`);
      query += ` AND a.name ILIKE $${params.length}`;
    }

    query += `
      GROUP BY a.id, a.name, a.description, a.logo_url, a.banner_url, a.address
      ORDER BY "memberCount" DESC, a.name ASC
      LIMIT 50
    `;

    const agencies = await this.agenciesRepository.manager.query(query, params);

    // Get user's pending requests
    const pendingRequests = await this.joinRequestsRepository.find({
      where: {
        customerId: userId,
        status: JoinRequestStatus.PENDING,
      },
      select: ['agencyId'],
    });
    const pendingAgencyIds = new Set(pendingRequests.map((r) => r.agencyId));

    return (
      agencies as {
        id: string;
        name: string;
        description?: string;
        logoUrl?: string;
        bannerUrl?: string;
        address?: string;
        memberCount: string;
      }[]
    ).map((agency) => ({
      id: agency.id,
      name: agency.name,
      description: agency.description,
      logoUrl: agency.logoUrl,
      bannerUrl: agency.bannerUrl,
      address: agency.address,
      memberCount: parseInt(agency.memberCount, 10),
      hasPendingRequest: pendingAgencyIds.has(agency.id),
      isCurrentAgency: existingMembership?.agencyId === agency.id,
    }));
  }

  /**
   * User requests to join an agency
   */
  async userRequestToJoinAgency(
    userId: string,
    agencyId: string,
    message?: string,
  ): Promise<AgencyJoinRequest> {
    // Check if user is already a member of another agency
    const existingMembership = await this.agencyMembersRepository.findOne({
      where: { customerId: userId, isActive: true },
    });
    if (existingMembership) {
      throw new BadRequestException(
        'Başqa agentliyin üzvü olduğunuz üçün yeni agentliyə qoşula bilməzsiniz',
      );
    }

    // Check if agency exists and is active
    const agency = await this.findOne(agencyId);
    if (!agency || !agency.isActive) {
      throw new NotFoundException('Agentlik tapılmadı');
    }

    // Check if there's already a pending request
    const existingRequest = await this.joinRequestsRepository.findOne({
      where: {
        agencyId,
        customerId: userId,
        status: JoinRequestStatus.PENDING,
      },
    });
    if (existingRequest) {
      throw new BadRequestException('Bu agentliyə artıq müraciət göndərmisiniz');
    }

    const request = this.joinRequestsRepository.create({
      agencyId,
      customerId: userId,
      status: JoinRequestStatus.PENDING,
      requestType: JoinRequestType.REQUEST,
      message,
    });

    const savedRequest = await this.joinRequestsRepository.save(request);

    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    console.log(
      `[AgenciesService] User ${customer?.mobileNumber} requested to join agency ${agency.name}`,
    );

    // Notify the agency owner about the join request (in-app)
    try {
      if (agency.ownerId) {
        const userName =
          (customer?.profileData?.firstName
            ? `${customer.profileData.firstName} ${customer.profileData.lastName || ''}`.trim()
            : '') || '';
        await this.notificationService.notifyAgencyJoinRequestReceived(
          agency.ownerId,
          agency.name,
          userName,
          customer?.mobileNumber || '',
          message,
        );

        // Send email to agency owner
        const owner = await this.customersRepository.findOne({ where: { id: agency.ownerId } });
        if (owner?.profileData?.email) {
          await this.emailNotificationService.sendAgencyJoinRequestNotification(
            owner.profileData.email,
            agency.name,
            userName || customer?.mobileNumber || 'İstifadəçi',
            message,
          );
        }
      }
    } catch (error) {
      console.error('[AgenciesService] Error sending join request notification to owner:', error);
    }

    return savedRequest;
  }

  /**
   * Get user's pending join requests
   */
  async getUserPendingRequests(userId: string): Promise<AgencyJoinRequest[]> {
    return this.joinRequestsRepository.find({
      where: {
        customerId: userId,
        status: JoinRequestStatus.PENDING,
        requestType: JoinRequestType.REQUEST,
      },
      relations: ['agency'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * User cancels their join request
   */
  async cancelUserJoinRequest(userId: string, requestId: string): Promise<void> {
    const request = await this.joinRequestsRepository.findOne({
      where: {
        id: requestId,
        customerId: userId,
        requestType: JoinRequestType.REQUEST,
        status: JoinRequestStatus.PENDING,
      },
    });

    if (!request) {
      throw new NotFoundException('Müraciət tapılmadı');
    }

    request.status = JoinRequestStatus.CANCELLED;
    await this.joinRequestsRepository.save(request);
  }

  /**
   * User leaves their current agency
   */
  async leaveAgency(userId: string): Promise<void> {
    const membership = await this.agencyMembersRepository.findOne({
      where: { customerId: userId, isActive: true },
      relations: ['agency'],
    });

    if (!membership) {
      throw new NotFoundException('Siz heç bir agentliyin üzvü deyilsiniz');
    }

    // Check if user is the owner - they cannot leave
    if (membership.agency?.ownerId === userId) {
      throw new BadRequestException('Agentliyin sahibi kimi ayrıla bilməzsiniz');
    }

    membership.isActive = false;
    await this.agencyMembersRepository.save(membership);

    console.log(`[AgenciesService] User ${userId} left agency ${membership.agency?.name}`);

    // Notify the agency owner that a member left
    try {
      if (membership.agency?.ownerId) {
        const customer = await this.customersRepository.findOne({ where: { id: userId } });
        const memberName =
          (customer?.profileData?.firstName
            ? `${customer.profileData.firstName} ${customer.profileData.lastName || ''}`.trim()
            : '') || '';
        await this.notificationService.notifyAgencyMemberLeft(
          membership.agency.ownerId,
          membership.agency.name,
          memberName,
          customer?.mobileNumber || '',
        );
      }
    } catch (error) {
      console.error('[AgenciesService] Error sending member left notification:', error);
    }
  }
}
