import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { UserPackage, Package, PackageType, UserPackageStatus } from '@apartments/database';
import { BalanceService } from './balance.service';
import { PackagesService } from './packages.service';

@Injectable()
export class UserPackageService {
  private readonly logger = new Logger(UserPackageService.name);

  constructor(
    @InjectRepository(UserPackage)
    private readonly userPackageRepository: Repository<UserPackage>,
    @InjectRepository(Package)
    private readonly packageRepository: Repository<Package>,
    private readonly balanceService: BalanceService,
    private readonly packagesService: PackagesService,
  ) {}

  /**
   * Purchase a package
   */
  async purchasePackage(
    userId: string,
    packageId: string,
    entityType: PackageType,
    entityId: string,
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

    // Check for active package and handle stacking
    const activePackage = await this.getActivePackage(userId, entityType, entityId);

    const now = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + pkg.durationDays);

    // Calculate start date based on stacking rules
    let startDate = now;
    if (activePackage && activePackage.status === UserPackageStatus.ACTIVE) {
      // If active package exists, new package starts when current one ends
      startDate = activePackage.endDate;
      endDate.setTime(startDate.getTime());
      endDate.setDate(endDate.getDate() + pkg.durationDays);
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
      serviceBalanceInitial: Number(pkg.serviceBalance),
      listingBalanceInitial: pkg.listingBalance,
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
   * Activate a package
   */
  async activatePackage(userPackageId: string): Promise<UserPackage> {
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
      // Package will be activated later (scheduled)
      this.logger.log(
        `Package ${userPackageId} scheduled for activation at ${userPackage.startDate}`,
      );
      return userPackage;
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
   * Expire packages (cron job)
   */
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
