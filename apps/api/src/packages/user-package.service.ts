import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { UserPackage, Package, PackageType, UserPackageStatus, Agency, AgencyMember, ResidentialComplex } from '@apartments/database';
import { BalanceService } from './balance.service';
import { PackagesService } from './packages.service';
import { PersonalAccountService } from './personal-account.service';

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
    private readonly balanceService: BalanceService,
    private readonly packagesService: PackagesService,
    private readonly personalAccountService: PersonalAccountService,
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
      const complex = await this.residentialComplexRepository.findOne({ where: { id: entityId, ownerId: userId } });
      if (!complex) {
        throw new BadRequestException('Bu kompleksə girişiniz yoxdur');
      }
    }

    // Validate and apply duration selection (default to package's duration)
    const selectedDuration = durationDays || pkg.durationDays;
    if (![30, 60, 90].includes(selectedDuration)) {
      throw new BadRequestException('Duration must be 30, 60, or 90 days');
    }

    // Scale balances and price proportionally based on duration multiplier
    const durationMultiplier = selectedDuration / 30;
    const scaledServiceBalance = Number(pkg.serviceBalance) * durationMultiplier;
    const scaledListingBalance = pkg.listingBalance
      ? Math.round(pkg.listingBalance * durationMultiplier)
      : undefined;
    const scaledPrice = Number(pkg.price) * durationMultiplier;

    // Deduct from personal account
    await this.personalAccountService.deduct(
      userId,
      scaledPrice,
      `Paket alışı: ${pkg.nameAz} (${selectedDuration} gün)`,
      entityType,
      entityId,
    );

    // Check for active package and handle stacking
    const activePackage = await this.getActivePackage(userId, entityType, entityId);

    const now = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + selectedDuration);

    // Calculate start date based on stacking rules
    let startDate = now;
    if (activePackage && activePackage.status === UserPackageStatus.ACTIVE) {
      // If active package exists, new package starts when current one ends
      startDate = activePackage.endDate;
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

    // If payment is already confirmed, activate immediately
    if (paymentRef) {
      await this.activatePackage(saved.id);
    }

    return saved;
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
   * Activate a package
   */
  async activatePackage(userPackageId: string, skipPageCheck = false): Promise<UserPackage> {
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
      const pagePublished = await this.isPagePublished(userPackage.entityType, userPackage.entityId);
      if (!pagePublished) {
        this.logger.log(
          `Package ${userPackageId} not activated: entity page not published yet`,
        );
        return userPackage;
      }
    }

    // Activate package
    userPackage.status = UserPackageStatus.ACTIVE;
    userPackage.activatedAt = now;

    // Initialize balances
    await this.balanceService.initializeServiceBalance(
      userPackage.userId,
      userPackage.entityType,
      userPackage.entityId,
      Number(userPackage.serviceBalanceInitial),
    );

    // Initialize listing balance if agency package
    if (userPackage.entityType === PackageType.AGENCY && userPackage.listingBalanceInitial) {
      await this.balanceService.initializeListingBalance(
        userPackage.entityId,
        userPackage.listingBalanceInitial,
      );
    }

    await this.userPackageRepository.save(userPackage);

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
    const where: any = { userId };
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
   * Get all user packages (admin)
   */
  async findAllUserPackages(
    entityType?: PackageType,
  ): Promise<UserPackage[]> {
    const where: any = {};
    if (entityType) {
      where.entityType = entityType;
    }

    return this.userPackageRepository.find({
      where,
      relations: ['package'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Activate all pending packages for an entity when its page is published
   */
  async activatePendingPackagesForEntity(entityType: PackageType, entityId: string): Promise<void> {
    const pendingPackages = await this.userPackageRepository.find({
      where: {
        entityType,
        entityId,
        status: UserPackageStatus.PENDING,
      },
    });

    for (const pkg of pendingPackages) {
      await this.activatePackage(pkg.id, true); // Skip page check since we know it's published
    }

    if (pendingPackages.length > 0) {
      this.logger.log(`Activated ${pendingPackages.length} pending packages for ${entityType}/${entityId}`);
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
   * Cron job - expire packages that have ended
   * Runs every 5 minutes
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
      this.logger.log(`Found ${expiredPackages.length} expired packages, expiring...`);

      for (const userPackage of expiredPackages) {
        // Update status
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
        }

        await this.userPackageRepository.save(userPackage);

        this.logger.log(`Package ${userPackage.id} expired and balances reset`);
      }

      this.logger.log(`Successfully expired ${expiredPackages.length} packages`);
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
}
