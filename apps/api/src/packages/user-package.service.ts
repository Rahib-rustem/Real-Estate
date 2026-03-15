import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Inject,
  forwardRef,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository, LessThan, MoreThan, Between } from 'typeorm';
import {
  UserPackage,
  Package,
  PackageType,
  PackageTier,
  UserPackageStatus,
  Agency,
  AgencyMember,
  ResidentialComplex,
  Customer,
} from '@apartments/database';
import { BalanceService } from './balance.service';
import { PackagesService } from './packages.service';
import { PersonalAccountService } from './personal-account.service';
import { NotificationService } from '../notifications/notification.service';
import { AuditLogService } from '../audit/audit-log.service';
import { AuditModule } from '@apartments/database';

import { getErrorMessage } from '../common/types/errors.types';
@Injectable()
export class UserPackageService {
  private readonly logger = new Logger(UserPackageService.name);

  constructor(
    @InjectRepository(UserPackage)
    private readonly userPackageRepository: Repository<UserPackage>,
    @InjectRepository(Package)
    private readonly packageRepository: Repository<Package>,
    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,
    @InjectRepository(AgencyMember)
    private readonly agencyMemberRepository: Repository<AgencyMember>,
    @InjectRepository(ResidentialComplex)
    private readonly residentialComplexRepository: Repository<ResidentialComplex>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly balanceService: BalanceService,
    private readonly packagesService: PackagesService,
    private readonly personalAccountService: PersonalAccountService,
    private readonly auditLogService: AuditLogService,
    @Optional()
    @Inject(forwardRef(() => NotificationService))
    private readonly notificationService?: NotificationService,
  ) {}

  /**
   * Purchase a package
   */
  async purchasePackage(
    userId: string,
    packageId: string,
    entityType: PackageType,
    entityId: string,
    durationDays?: number,
    paymentRef?: string,
  ): Promise<UserPackage> {
    // Get package details
    const pkg = await this.packagesService.findOne(packageId);

    // Validate package type matches entity type
    if (pkg.type !== entityType) {
      throw new BadRequestException(
        `Package type ${pkg.type} does not match entity type ${entityType}`,
      );
    }

    // Verify user owns the entity
    if (entityType === PackageType.AGENCY) {
      await this.verifyAgencyMembership(userId, entityId);
    } else if (entityType === PackageType.RESIDENTIAL_COMPLEX) {
      const complex = await this.residentialComplexRepository.findOne({
        where: { id: entityId, ownerId: userId },
      });
      if (!complex) {
        throw new BadRequestException('Bu kompleksə girişiniz yoxdur');
      }
    } else if (entityType === PackageType.INDIVIDUAL_AGENT) {
      if (entityId !== userId) {
        throw new BadRequestException('Fərdi agent paketi yalnız öz hesabınız üçün alına bilər');
      }
    }

    // Validate and apply duration selection (default to package's duration)
    const selectedDuration = durationDays || pkg.durationDays;
    if (![10, 30, 60, 90].includes(selectedDuration)) {
      throw new BadRequestException('Duration must be 10, 30, 60, or 90 days');
    }

    // Scale balances and price proportionally based on duration multiplier (base 30 days)
    // Trial packages are already calibrated for their duration, so skip scaling for them
    const isTrial = pkg.tier === PackageTier.TRIAL;
    const durationMultiplier = isTrial ? 1 : selectedDuration / 30;
    const scaledServiceBalance = Math.round(Number(pkg.serviceBalance) * durationMultiplier);
    const scaledListingBalance = pkg.listingBalance
      ? Math.round(pkg.listingBalance * durationMultiplier)
      : undefined;
    const scaledPrice = Math.round(Number(pkg.price) * durationMultiplier * 100) / 100;

    // Deduct from personal account (skip if free e.g. trial)
    if (scaledPrice > 0) {
      await this.personalAccountService.deduct(
        userId,
        scaledPrice,
        `Paket alışı: ${pkg.nameAz} (${selectedDuration} gün)`,
        entityType,
        entityId,
      );
    }

    // Prevent duplicate pending package purchases
    const existingPending = await this.userPackageRepository.find({
      where: {
        userId,
        entityType,
        entityId,
        status: UserPackageStatus.PENDING,
      },
      relations: ['package'],
    });

    if (existingPending.length > 0) {
      const sameTier = existingPending.find((p) => p.packageId === packageId);
      if (sameTier) {
        throw new BadRequestException('Bu paketiniz artıq mövcuddur');
      }
      const existingName =
        existingPending[0].package?.nameAz || existingPending[0].package?.name || 'Paket';
      throw new BadRequestException(
        `Sizin artıq gözləyən paketiniz var (${existingName}). Əvvəlcə onu ləğv edin və ya bitməsini gözləyin.`,
      );
    }

    // Check for active package and handle stacking
    // Note: Trial is stored on Agency/ResidentialComplex, NOT as UserPackage. getActivePackage returns null when only trial is active.
    const activePackage = await this.getActivePackage(userId, entityType, entityId);
    const trialEndAt = await this.getEntityTrialEndAt(entityType, entityId);

    const now = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + selectedDuration);

    // Calculate start date based on stacking rules
    let startDate = now;
    if (activePackage && activePackage.status === UserPackageStatus.ACTIVE) {
      // If active UserPackage exists, new package starts when current one ends
      startDate = activePackage.endDate;
      endDate.setTime(startDate.getTime());
      endDate.setDate(endDate.getDate() + selectedDuration);
    } else if (trialEndAt && trialEndAt > now) {
      // Trial is active (stored on entity, not UserPackage). Purchased package should be PENDING until trial ends.
      startDate = trialEndAt;
      endDate.setTime(startDate.getTime());
      endDate.setDate(endDate.getDate() + selectedDuration);
    }

    // Create user package subscription
    const userPackage = this.userPackageRepository.create({
      userId,
      packageId: pkg.id,
      entityType,
      entityId,
      startDate,
      endDate,
      status: UserPackageStatus.PENDING,
      serviceBalanceInitial: scaledServiceBalance,
      listingBalanceInitial: scaledListingBalance,
      paymentRef,
    });

    const saved = await this.userPackageRepository.save(userPackage);

    // Send package purchased email notification
    if (this.notificationService) {
      try {
        const customer = await this.customerRepository.findOne({ where: { id: userId } });
        if (customer?.profileData?.email) {
          let entityName = '';
          if (entityType === PackageType.AGENCY) {
            const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
            entityName = agency?.name || 'Agentlik';
          } else if (entityType === PackageType.RESIDENTIAL_COMPLEX) {
            const complex = await this.residentialComplexRepository.findOne({
              where: { id: entityId },
            });
            entityName = complex?.name || 'Yaşayış Kompleksi';
          } else {
            entityName = 'Fərdi agent';
          }

          await this.notificationService.sendPackagePurchasedNotification(
            customer.profileData.email,
            pkg.nameAz || pkg.name,
            entityName,
            entityType,
            scaledPrice,
            selectedDuration,
            startDate,
            endDate,
          );
        }
      } catch (error: unknown) {
        this.logger.warn(`Failed to send package purchased email: ${getErrorMessage(error)}`);
      }
    }

    // Payment is already complete (we deducted from personal account above). Activate immediately
    // so service balance and listing balance are created — required for promotions and listings.
    // Previously we only activated when paymentRef was set, which broke "trial → buy paid → promote".
    await this.activatePackage(saved.id);

    return saved;
  }

  /**
   * Get trial end date if entity has active trial. Trial is stored on Agency/ResidentialComplex, not as UserPackage.
   * Returns null if no trial or trial expired.
   */
  async getEntityTrialEndAt(entityType: PackageType, entityId: string): Promise<Date | null> {
    if (entityType === PackageType.INDIVIDUAL_AGENT) return null;

    const now = new Date();
    if (entityType === PackageType.AGENCY) {
      const agency = await this.agencyRepository.findOne({
        where: { id: entityId },
        select: ['id', 'trialStartAt', 'trialEndAt', 'trialIsActive'],
      });
      if (
        agency?.trialStartAt &&
        agency?.trialEndAt &&
        agency.trialIsActive === true &&
        agency.trialEndAt > now
      ) {
        return agency.trialEndAt;
      }
    } else if (entityType === PackageType.RESIDENTIAL_COMPLEX) {
      const complex = await this.residentialComplexRepository.findOne({
        where: { id: entityId },
        select: ['id', 'trialStartAt', 'trialEndAt', 'trialIsActive'],
      });
      if (
        complex?.trialStartAt &&
        complex?.trialEndAt &&
        complex.trialIsActive === true &&
        complex.trialEndAt > now
      ) {
        return complex.trialEndAt;
      }
    }
    return null;
  }

  /**
   * Check if the entity page (agency/complex) is published and ready
   */
  async isPagePublished(entityType: PackageType, entityId: string): Promise<boolean> {
    if (entityType === PackageType.AGENCY) {
      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      return !!agency && agency.isActive;
    } else if (entityType === PackageType.RESIDENTIAL_COMPLEX) {
      const complex = await this.residentialComplexRepository.findOne({ where: { id: entityId } });
      return !!complex && complex.status === 'active';
    } else if (entityType === PackageType.INDIVIDUAL_AGENT) {
      return true; // Fərdi agent has no brand page; package activates immediately
    }
    return false;
  }

  /**
   * Verify user is a member of the agency
   */
  async verifyAgencyMembership(userId: string, agencyId: string): Promise<void> {
    const member = await this.agencyMemberRepository.findOne({
      where: { customerId: userId, agencyId, isActive: true },
    });
    if (!member) {
      throw new BadRequestException('Bu agentliyə girişiniz yoxdur');
    }
  }

  /**
   * Verify user owns the residential complex (for service balance top-up, package purchase, etc.)
   */
  async verifyComplexOwnership(userId: string, complexId: string): Promise<void> {
    const complex = await this.residentialComplexRepository.findOne({
      where: { id: complexId, ownerId: userId },
    });
    if (!complex) {
      throw new BadRequestException('Bu kompleksə girişiniz yoxdur');
    }
  }

  /**
   * Activate a package
   */
  async activatePackage(
    userPackageId: string,
    skipPageCheck = false,
    adminId?: string,
  ): Promise<UserPackage> {
    const userPackage = await this.userPackageRepository.findOne({
      where: { id: userPackageId },
      relations: ['package'],
    });

    if (!userPackage) {
      throw new NotFoundException(`User package ${userPackageId} not found`);
    }

    if (userPackage.status === UserPackageStatus.ACTIVE) {
      return userPackage; // Already active
    }

    if (userPackage.status === UserPackageStatus.EXPIRED) {
      throw new BadRequestException('Cannot activate expired package');
    }

    const now = new Date();

    // Check if it's time to activate
    if (userPackage.startDate > now) {
      this.logger.log(
        `Package ${userPackageId} scheduled for activation at ${userPackage.startDate}`,
      );
      return userPackage;
    }

    // Check if the entity page is published (unless skipped by admin)
    if (!skipPageCheck) {
      const pagePublished = await this.isPagePublished(
        userPackage.entityType,
        userPackage.entityId,
      );
      if (!pagePublished) {
        this.logger.log(`Package ${userPackageId} not activated: entity page not published yet`);
        return userPackage;
      }
    }

    // Activate package
    userPackage.status = UserPackageStatus.ACTIVE;
    userPackage.activatedAt = now;

    // Initialize balances (skip service balance for INDIVIDUAL_AGENT – no service balance)
    if (userPackage.entityType !== PackageType.INDIVIDUAL_AGENT) {
      await this.balanceService.initializeServiceBalance(
        userPackage.userId,
        userPackage.entityType,
        userPackage.entityId,
        Number(userPackage.serviceBalanceInitial),
      );
    }

    // Initialize listing balance: agency → ListingBalance; INDIVIDUAL_AGENT → IndividualAgentListingBalance
    if (userPackage.entityType === PackageType.AGENCY && userPackage.listingBalanceInitial) {
      await this.balanceService.initializeListingBalance(
        userPackage.entityId,
        userPackage.listingBalanceInitial,
      );
    } else if (
      userPackage.entityType === PackageType.INDIVIDUAL_AGENT &&
      userPackage.listingBalanceInitial
    ) {
      await this.balanceService.initializeIndividualAgentListingBalance(
        userPackage.userId,
        userPackage.listingBalanceInitial,
      );
    }

    await this.userPackageRepository.save(userPackage);

    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.TRANSACTIONS,
        action: 'updated',
        entityType: 'user_package',
        entityId: userPackageId,
        entityName: userPackage.package?.name,
        actionDescription: 'User package manually activated by admin',
      });
    }

    // Send package activated email notification
    if (this.notificationService) {
      try {
        const customer = await this.customerRepository.findOne({
          where: { id: userPackage.userId },
        });
        if (customer?.profileData?.email) {
          let entityName = '';
          if (userPackage.entityType === PackageType.AGENCY) {
            const agency = await this.agencyRepository.findOne({
              where: { id: userPackage.entityId },
            });
            entityName = agency?.name || 'Agentlik';
          } else if (userPackage.entityType === PackageType.RESIDENTIAL_COMPLEX) {
            const complex = await this.residentialComplexRepository.findOne({
              where: { id: userPackage.entityId },
            });
            entityName = complex?.name || 'Yaşayış Kompleksi';
          } else {
            entityName = 'Fərdi agent';
          }

          await this.notificationService.sendPackageActivatedNotification(
            customer.profileData.email,
            userPackage.package?.nameAz || userPackage.package?.name || 'Paket',
            entityName,
            userPackage.entityType,
            Number(userPackage.serviceBalanceInitial),
            userPackage.listingBalanceInitial || undefined,
          );
        }
      } catch (error: unknown) {
        this.logger.warn(`Failed to send package activated email: ${getErrorMessage(error)}`);
      }
    }

    this.logger.log(`Package ${userPackageId} activated successfully`);

    return userPackage;
  }

  /**
   * Get active package for user/entity
   */
  async getActivePackage(
    userId: string,
    entityType: PackageType,
    entityId: string,
  ): Promise<UserPackage | null> {
    const now = new Date();

    return this.userPackageRepository.findOne({
      where: {
        userId,
        entityType,
        entityId,
        status: UserPackageStatus.ACTIVE,
        startDate: LessThan(now),
        endDate: MoreThan(now),
      },
      relations: ['package'],
      order: { endDate: 'DESC' }, // Get the one with latest end date
    });
  }

  /**
   * Get current package (active OR pending) for user/entity
   * This allows users to see their purchased package even before entity is published
   */
  async getCurrentPackage(
    userId: string,
    entityType: PackageType,
    entityId: string,
  ): Promise<UserPackage | null> {
    // First try to get active package
    const activePackage = await this.getActivePackage(userId, entityType, entityId);
    if (activePackage) {
      return activePackage;
    }

    // If no active package, get the most recent pending package
    return this.userPackageRepository.findOne({
      where: {
        userId,
        entityType,
        entityId,
        status: UserPackageStatus.PENDING,
      },
      relations: ['package'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get all packages for user/entity
   */
  async getUserPackages(
    userId: string,
    entityType?: PackageType,
    entityId?: string,
  ): Promise<UserPackage[]> {
    const where: { userId: string; entityType?: PackageType; entityId?: string } = { userId };
    if (entityType) {
      where.entityType = entityType;
    }
    if (entityId) {
      where.entityId = entityId;
    }

    return this.userPackageRepository.find({
      where,
      relations: ['package'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get count of pending user packages (admin) - subscriptions awaiting activation
   */
  async getPendingUserPackagesCount(): Promise<number> {
    return this.userPackageRepository.count({
      where: { status: UserPackageStatus.PENDING },
    });
  }

  /**
   * Get all user packages (admin)
   */
  async findAllUserPackages(entityType?: PackageType): Promise<UserPackage[]> {
    const where: { entityType?: PackageType } = {};
    if (entityType) {
      where.entityType = entityType;
    }

    return this.userPackageRepository.find({
      where,
      relations: ['package', 'user'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Activate all pending packages for an entity when its page is published
   */
  async activatePendingPackagesForEntity(entityType: PackageType, entityId: string): Promise<void> {
    const now = new Date();
    const pendingPackages = await this.userPackageRepository.find({
      where: {
        entityType,
        entityId,
        status: UserPackageStatus.PENDING,
      },
      order: { startDate: 'ASC', createdAt: 'ASC' },
    });

    // Only activate the first package whose startDate has passed
    const eligible = pendingPackages.find((pkg) => pkg.startDate <= now);
    if (eligible) {
      await this.activatePackage(eligible.id, true); // Skip page check since we know it's published
      this.logger.log(
        `Activated first eligible pending package ${eligible.id} for ${entityType}/${entityId} (${pendingPackages.length} total pending)`,
      );
    }
  }

  /**
   * Get package discount for user/entity
   */
  async getPackageDiscount(
    userId: string,
    entityType: PackageType,
    entityId: string,
  ): Promise<number> {
    const activePackage = await this.getActivePackage(userId, entityType, entityId);

    if (!activePackage || !activePackage.package) {
      return 0; // No active package, no discount
    }

    return activePackage.package.discountPercent || 0;
  }

  /**
   * Calculate pro-rated credit for remaining package time
   * Returns the credit amount based on unused portion of the current package
   */
  calculateProRatedCredit(userPackage: UserPackage): {
    daysRemaining: number;
    totalDays: number;
    percentRemaining: number;
    creditAmount: number;
    serviceBalanceCredit: number;
    listingBalanceCredit: number;
  } {
    const now = new Date();
    const startDate = new Date(userPackage.startDate);
    const endDate = new Date(userPackage.endDate);

    // Total days in the package period
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    // Remaining days
    const daysRemaining = Math.max(
      0,
      Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
    );

    // Percentage remaining
    const percentRemaining = totalDays > 0 ? (daysRemaining / totalDays) * 100 : 0;

    // Calculate package price (assuming 30-day base)
    const basePrice = Number(userPackage.package?.price || 0);
    const durationMultiplier = totalDays / 30;
    const originalPrice = basePrice * durationMultiplier;

    // Pro-rated credit for money
    const creditAmount = (percentRemaining / 100) * originalPrice;

    // Pro-rated service balance credit
    const serviceBalanceCredit =
      (percentRemaining / 100) * Number(userPackage.serviceBalanceInitial || 0);

    // Pro-rated listing balance credit (rounded down)
    const listingBalanceCredit = Math.floor(
      (percentRemaining / 100) * (userPackage.listingBalanceInitial || 0),
    );

    return {
      daysRemaining,
      totalDays,
      percentRemaining: Number(percentRemaining.toFixed(2)),
      creditAmount: Number(creditAmount.toFixed(2)),
      serviceBalanceCredit: Number(serviceBalanceCredit.toFixed(2)),
      listingBalanceCredit,
    };
  }

  /**
   * Get upgrade options for current package
   * Returns available packages that can be upgraded to, with pricing
   */
  async getUpgradeOptions(
    userId: string,
    userPackageId: string,
  ): Promise<{
    currentPackage: UserPackage;
    proRatedCredit: ReturnType<UserPackageService['calculateProRatedCredit']>;
    upgradeOptions: Array<{
      package: Package;
      originalPrice: number;
      upgradePrice: number;
      savings: number;
    }>;
  }> {
    const userPackage = await this.userPackageRepository.findOne({
      where: { id: userPackageId, userId },
      relations: ['package'],
    });

    if (!userPackage) {
      throw new NotFoundException(`User package ${userPackageId} not found`);
    }

    if (userPackage.status !== UserPackageStatus.ACTIVE) {
      throw new BadRequestException('Can only upgrade active packages');
    }

    if (!userPackage.package) {
      throw new BadRequestException('Package details not found');
    }

    const proRatedCredit = this.calculateProRatedCredit(userPackage);

    // Get all packages of the same type that have higher value
    const allPackages = await this.packageRepository.find({
      where: {
        type: userPackage.entityType,
        isActive: true,
      },
      order: { price: 'ASC' },
    });

    const currentPrice = Number(userPackage.package.price);
    const upgradeOptions = allPackages
      .filter((pkg) => Number(pkg.price) > currentPrice) // Only higher tier packages
      .map((pkg) => {
        const originalPrice = Number(pkg.price);
        const upgradePrice = Math.max(0, originalPrice - proRatedCredit.creditAmount);
        return {
          package: pkg,
          originalPrice,
          upgradePrice: Number(upgradePrice.toFixed(2)),
          savings: Number(proRatedCredit.creditAmount.toFixed(2)),
        };
      });

    return {
      currentPackage: userPackage,
      proRatedCredit,
      upgradeOptions,
    };
  }

  /**
   * Upgrade current package to a higher tier package
   * Applies pro-rated credit from remaining time on current package
   */
  async upgradePackage(
    userId: string,
    currentPackageId: string,
    newPackageId: string,
  ): Promise<UserPackage> {
    const userPackage = await this.userPackageRepository.findOne({
      where: { id: currentPackageId, userId },
      relations: ['package'],
    });

    if (!userPackage) {
      throw new NotFoundException(`User package ${currentPackageId} not found`);
    }

    if (userPackage.status !== UserPackageStatus.ACTIVE) {
      throw new BadRequestException('Can only upgrade active packages');
    }

    const newPackage = await this.packagesService.findOne(newPackageId);

    // Validate it's actually an upgrade (higher price)
    if (Number(newPackage.price) <= Number(userPackage.package?.price || 0)) {
      throw new BadRequestException('New package must be higher tier than current package');
    }

    // Validate same type
    if (newPackage.type !== userPackage.entityType) {
      throw new BadRequestException('Cannot upgrade to a package of different type');
    }

    // Re-validate entity ownership (user may have left agency since original purchase)
    if (userPackage.entityType === PackageType.AGENCY) {
      await this.verifyAgencyMembership(userId, userPackage.entityId);
    } else if (userPackage.entityType === PackageType.RESIDENTIAL_COMPLEX) {
      const complex = await this.residentialComplexRepository.findOne({
        where: { id: userPackage.entityId, ownerId: userId },
      });
      if (!complex) {
        throw new BadRequestException('Bu kompleksə girişiniz yoxdur');
      }
    }

    // Calculate pro-rated credit
    const proRatedCredit = this.calculateProRatedCredit(userPackage);

    // Calculate upgrade price
    const newPackagePrice = Number(newPackage.price);
    const upgradePrice = Math.max(0, newPackagePrice - proRatedCredit.creditAmount);

    this.logger.log(
      `Upgrading package ${currentPackageId} to ${newPackageId}. Credit: ${proRatedCredit.creditAmount} AZN, Upgrade price: ${upgradePrice} AZN`,
    );

    // Deduct upgrade price from personal account
    if (upgradePrice > 0) {
      await this.personalAccountService.deduct(
        userId,
        upgradePrice,
        `Paket yüksəltməsi: ${userPackage.package?.nameAz} → ${newPackage.nameAz} (${proRatedCredit.creditAmount.toFixed(2)} AZN kredit tətbiq edildi)`,
        userPackage.entityType,
        userPackage.entityId,
      );
    }

    const now = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + newPackage.durationDays);

    // Create new package subscription
    const newUserPackage = this.userPackageRepository.create({
      userId,
      packageId: newPackage.id,
      entityType: userPackage.entityType,
      entityId: userPackage.entityId,
      startDate: now,
      endDate,
      status: UserPackageStatus.ACTIVE,
      activatedAt: now,
      serviceBalanceInitial: Number(newPackage.serviceBalance),
      listingBalanceInitial: newPackage.listingBalance,
      autoRenew: userPackage.autoRenew, // Preserve auto-renew setting
      paymentRef: `upgrade_${currentPackageId}_${Date.now()}`,
    });

    const savedNewPackage = await this.userPackageRepository.save(newUserPackage);

    // Cancel current package (upgrade terminates it)
    userPackage.status = UserPackageStatus.CANCELLED;
    userPackage.expiredAt = now;
    await this.userPackageRepository.save(userPackage);

    // Update service balance (add the difference)
    const currentServiceBalance = await this.balanceService.getOrCreateServiceBalance(
      userId,
      userPackage.entityType,
      userPackage.entityId,
    );
    const newServiceBalance = Number(newPackage.serviceBalance);
    const serviceBalanceDiff = newServiceBalance - proRatedCredit.serviceBalanceCredit;

    if (serviceBalanceDiff > 0) {
      await this.balanceService.topUpServiceBalance(
        userId,
        userPackage.entityType,
        userPackage.entityId,
        serviceBalanceDiff,
      );
    }

    // Update listing balance for agencies
    if (userPackage.entityType === PackageType.AGENCY && newPackage.listingBalance) {
      const currentListingBalance = await this.balanceService.getOrCreateListingBalance(
        userPackage.entityId,
      );
      const listingBalanceDiff = newPackage.listingBalance - proRatedCredit.listingBalanceCredit;

      if (listingBalanceDiff > 0) {
        await this.balanceService.addListingBalance(userPackage.entityId, listingBalanceDiff);
      }
    }

    this.logger.log(`Successfully upgraded package ${currentPackageId} to ${savedNewPackage.id}`);

    return savedNewPackage;
  }

  /**
   * Toggle auto-renewal for a user package
   */
  async toggleAutoRenewal(
    userId: string,
    userPackageId: string,
    autoRenew: boolean,
  ): Promise<UserPackage> {
    const userPackage = await this.userPackageRepository.findOne({
      where: { id: userPackageId, userId },
      relations: ['package'],
    });

    if (!userPackage) {
      throw new NotFoundException(`User package ${userPackageId} not found`);
    }

    if (
      userPackage.status !== UserPackageStatus.ACTIVE &&
      userPackage.status !== UserPackageStatus.PENDING
    ) {
      throw new BadRequestException('Can only set auto-renewal for active or pending packages');
    }

    userPackage.autoRenew = autoRenew;

    // Clear failed flag if enabling auto-renewal
    if (autoRenew) {
      userPackage.autoRenewFailedAt = undefined;
    }

    await this.userPackageRepository.save(userPackage);

    this.logger.log(
      `Auto-renewal ${autoRenew ? 'enabled' : 'disabled'} for package ${userPackageId}`,
    );

    return userPackage;
  }

  /**
   * Cancel a pending package and refund to personal account
   */
  async cancelPendingPackage(userId: string, userPackageId: string): Promise<UserPackage> {
    const userPackage = await this.userPackageRepository.findOne({
      where: { id: userPackageId, userId },
      relations: ['package'],
    });

    if (!userPackage) {
      throw new NotFoundException('Paket tapılmadı');
    }

    if (userPackage.status !== UserPackageStatus.PENDING) {
      throw new BadRequestException('Yalnız gözləyən paketlər ləğv edilə bilər');
    }

    // Calculate the price that was paid (same logic as purchasePackage)
    const pkg = userPackage.package;
    const isTrial = pkg?.tier === PackageTier.TRIAL;
    const totalDays = Math.ceil(
      (new Date(userPackage.endDate).getTime() - new Date(userPackage.startDate).getTime()) /
        (1000 * 60 * 60 * 24),
    );
    const durationMultiplier = isTrial ? 1 : totalDays / 30;
    const refundAmount = pkg ? Math.round(Number(pkg.price) * durationMultiplier * 100) / 100 : 0;

    // Refund to personal account
    if (refundAmount > 0) {
      await this.personalAccountService.refund(
        userId,
        refundAmount,
        `Paket ləğvi qaytarması: ${pkg?.nameAz || pkg?.name || 'Paket'}`,
        userPackage.entityType,
        userPackage.entityId,
      );
    }

    // Mark as cancelled
    userPackage.status = UserPackageStatus.CANCELLED;
    userPackage.expiredAt = new Date();
    await this.userPackageRepository.save(userPackage);

    this.logger.log(
      `Pending package ${userPackageId} cancelled. Refunded ${refundAmount} AZN to user ${userId}`,
    );

    return userPackage;
  }

  /**
   * Cron job - expire packages that have ended
   * Runs every 5 minutes
   * Also handles auto-renewal for packages with autoRenew enabled
   */
  @Cron('*/5 * * * *')
  async expirePackages(): Promise<void> {
    const now = new Date();

    const expiredPackages = await this.userPackageRepository.find({
      where: {
        status: UserPackageStatus.ACTIVE,
        endDate: LessThan(now),
      },
      relations: ['package'],
    });

    if (expiredPackages.length > 0) {
      this.logger.log(`Found ${expiredPackages.length} expired packages, processing...`);

      for (const userPackage of expiredPackages) {
        // Check if auto-renewal is enabled
        if (userPackage.autoRenew && userPackage.package) {
          // Skip auto-renew if there's already a pending package (user bought a replacement)
          const existingPending = await this.userPackageRepository.findOne({
            where: {
              userId: userPackage.userId,
              entityType: userPackage.entityType,
              entityId: userPackage.entityId,
              status: UserPackageStatus.PENDING,
            },
          });

          if (existingPending) {
            this.logger.log(
              `Auto-renew skipped for package ${userPackage.id}: pending package ${existingPending.id} exists`,
            );
            // Fall through to normal expiration — the pending package will activate via cron
          } else {
          try {
            // Attempt auto-renewal by purchasing the same package
            await this.purchasePackage(
              userPackage.userId,
              userPackage.packageId,
              userPackage.entityType,
              userPackage.entityId,
              userPackage.package.durationDays,
              `auto_renew_${Date.now()}`,
            );

            this.logger.log(`Package ${userPackage.id} auto-renewed successfully`);

            // Mark original as expired (new one is now active)
            userPackage.status = UserPackageStatus.EXPIRED;
            userPackage.expiredAt = now;
            await this.userPackageRepository.save(userPackage);

            // Send auto-renewal success notification
            if (this.notificationService) {
              const customer = await this.customerRepository.findOne({
                where: { id: userPackage.userId },
              });
              if (customer?.profileData?.email) {
                await this.notificationService.sendEmail({
                  to: customer.profileData.email,
                  subject: 'Paketiniz avtomatik yeniləndi',
                  body: `Hörmətli istifadəçi,\n\n"${userPackage.package.nameAz}" paketiniz avtomatik olaraq yeniləndi.\n\nTəşəkkürlər!`,
                  html: `<p>Hörmətli istifadəçi,</p><p>"<strong>${userPackage.package.nameAz}</strong>" paketiniz avtomatik olaraq yeniləndi.</p><p>Təşəkkürlər!</p>`,
                });
              }
            }

            continue; // Skip normal expiration
          } catch (error: unknown) {
            this.logger.warn(
              `Auto-renewal failed for package ${userPackage.id}: ${getErrorMessage(error)}`,
            );

            // Mark auto-renewal as failed
            userPackage.autoRenewFailedAt = now;
            await this.userPackageRepository.save(userPackage);

            // Send auto-renewal failure notification
            if (this.notificationService) {
              const customer = await this.customerRepository.findOne({
                where: { id: userPackage.userId },
              });
              if (customer?.profileData?.email) {
                await this.notificationService.sendEmail({
                  to: customer.profileData.email,
                  subject: 'Paketiniz avtomatik yenilənə bilmədi',
                  body: `Hörmətli istifadəçi,\n\n"${userPackage.package.nameAz}" paketiniz avtomatik yenilənə bilmədi.\n\nSəbəb: ${getErrorMessage(error)}\n\nZəhmət olmasa şəxsi hesab balansınızı artırın və paketi əl ilə yeniləyin.\n\nTəşəkkürlər!`,
                  html: `<p>Hörmətli istifadəçi,</p><p>"<strong>${userPackage.package.nameAz}</strong>" paketiniz avtomatik yenilənə bilmədi.</p><p><strong>Səbəb:</strong> ${getErrorMessage(error)}</p><p>Zəhmət olmasa şəxsi hesab balansınızı artırın və paketi əl ilə yeniləyin.</p><p>Təşəkkürlər!</p>`,
                });
              }
            }
          }
          } // end else (no existingPending)
        }

        // Normal expiration (no auto-renew or auto-renew failed, or pending package exists)
        userPackage.status = UserPackageStatus.EXPIRED;
        userPackage.expiredAt = now;

        // Reset balances
        await this.balanceService.resetServiceBalance(
          userPackage.userId,
          userPackage.entityType,
          userPackage.entityId,
        );

        if (userPackage.entityType === PackageType.AGENCY) {
          await this.balanceService.resetListingBalance(userPackage.entityId);
        } else if (userPackage.entityType === PackageType.INDIVIDUAL_AGENT) {
          await this.balanceService.resetIndividualAgentListingBalance(userPackage.userId);
        }

        await this.userPackageRepository.save(userPackage);

        // Start grace period on entity if no other active package exists
        const otherActive = await this.getActivePackage(
          userPackage.userId,
          userPackage.entityType,
          userPackage.entityId,
        );
        if (!otherActive) {
          const gracePeriodEnd = new Date();
          gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 3);

          if (userPackage.entityType === PackageType.AGENCY) {
            await this.agencyRepository.update(userPackage.entityId, {
              trialGracePeriodEndAt: gracePeriodEnd,
            });
          } else if (userPackage.entityType === PackageType.RESIDENTIAL_COMPLEX) {
            await this.residentialComplexRepository.update(userPackage.entityId, {
              trialGracePeriodEndAt: gracePeriodEnd,
            });
          }

          this.logger.log(
            `Grace period set until ${gracePeriodEnd.toISOString()} for ${userPackage.entityType}/${userPackage.entityId}`,
          );
        }

        this.logger.log(`Package ${userPackage.id} expired and balances reset`);
      }

      this.logger.log(`Successfully processed ${expiredPackages.length} packages`);
    }
  }

  /**
   * Cron job - activate scheduled packages
   * Runs every 5 minutes to activate packages that are ready
   */
  @Cron('*/5 * * * *') // Every 5 minutes
  async activateScheduledPackages(): Promise<void> {
    const now = new Date();

    const scheduledPackages = await this.userPackageRepository.find({
      where: {
        status: UserPackageStatus.PENDING,
        startDate: LessThan(now),
      },
      relations: ['package'],
    });

    if (scheduledPackages.length > 0) {
      this.logger.log(`Found ${scheduledPackages.length} scheduled packages, activating...`);

      for (const userPackage of scheduledPackages) {
        await this.activatePackage(userPackage.id);
      }

      this.logger.log(`Successfully activated ${scheduledPackages.length} packages`);
    }
  }

  /**
   * Cron job - send package expiry notifications
   * Runs daily at 9 AM to notify users when packages are expiring in 7, 3, or 1 days
   */
  @Cron('0 9 * * *') // Every day at 9 AM
  async sendPackageExpiryNotifications(): Promise<void> {
    if (!this.notificationService) {
      this.logger.warn('NotificationService not available, skipping package expiry notifications');
      return;
    }

    const now = new Date();
    const notificationDays = [3, 1]; // Days before expiry to send notifications

    for (const daysRemaining of notificationDays) {
      const targetDate = new Date(now);
      targetDate.setDate(targetDate.getDate() + daysRemaining);

      // Find packages expiring on the target date (within the day)
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      const expiringPackages = await this.userPackageRepository.find({
        where: {
          status: UserPackageStatus.ACTIVE,
          endDate: Between(startOfDay, endOfDay),
        },
        relations: ['package'],
      });

      if (expiringPackages.length > 0) {
        this.logger.log(
          `Found ${expiringPackages.length} packages expiring in ${daysRemaining} day(s)`,
        );

        for (const userPackage of expiringPackages) {
          try {
            // Get user email
            const customer = await this.customerRepository.findOne({
              where: { id: userPackage.userId },
            });

            if (!customer?.profileData?.email) {
              this.logger.warn(`No email for user ${userPackage.userId}, skipping notification`);
              continue;
            }

            // Get entity name for the notification
            let entityName = '';
            if (userPackage.entityType === PackageType.AGENCY) {
              const agency = await this.agencyRepository.findOne({
                where: { id: userPackage.entityId },
              });
              entityName = agency?.name || 'Agentlik';
            } else if (userPackage.entityType === PackageType.RESIDENTIAL_COMPLEX) {
              const complex = await this.residentialComplexRepository.findOne({
                where: { id: userPackage.entityId },
              });
              entityName = complex?.name || 'Yaşayış Kompleksi';
            } else if (userPackage.entityType === PackageType.INDIVIDUAL_AGENT) {
              entityName = 'Fərdi agent';
            }

            await this.notificationService.sendPackageExpiringNotification(
              customer.profileData.email,
              userPackage.package?.nameAz || 'Paket',
              entityName,
              userPackage.entityType,
              daysRemaining,
              userPackage.endDate,
            );

            this.logger.log(
              `Sent expiry notification for package ${userPackage.id} (${daysRemaining} days remaining)`,
            );
          } catch (error: unknown) {
            this.logger.error(
              `Error sending expiry notification for package ${userPackage.id}: ${getErrorMessage(error)}`,
            );
          }
        }
      }
    }
  }
}
