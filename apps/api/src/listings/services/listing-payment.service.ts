import { Injectable, BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Customer, Listing } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';
import { PersonalAccountService } from '../../packages/personal-account.service';
import { BalanceService } from '../../packages/balance.service';
import { AgenciesService } from '../../agencies/agencies.service';
import { ResidentialComplexesService } from '../../residential-complexes/residential-complexes.service';
import { UserPackageService } from '../../packages/user-package.service';
import { PackageType } from '@apartments/database';
import { ListingExpirationService } from './listing-expiration.service';

// Listing payment configuration (matching bina.az)
export const LISTING_PAYMENT_CONFIG = {
  // Individual users get 1 FREE listing per 30 days
  FREE_LISTING_PERIOD_DAYS: 30,
  // Price for additional listings (in AZN)
  LISTING_PRICE: 3,
  // Agencies with packages can use listing balance
  // Agencies without packages pay per listing
};

export interface ListingPaymentCheck {
  requiresPayment: boolean;
  reason:
    | 'free_listing'
    | 'agency_package'
    | 'individual_agent_package'
    | 'trial'
    | 'payment_required'
    | 'blocked';
  price?: number;
  canPayFromBalance?: boolean;
  currentBalance?: number;
  agencyListingQuota?: number;
  individualAgentListingQuota?: number;
  freeListingExpiresAt?: Date;
  trialEndsAt?: Date;
  trialRemaining?: number;
  trialQuota?: number;
  blockedReason?: string;
  blockedReasonAz?: string;
}

export interface ListingPaymentResult {
  success: boolean;
  paymentMethod:
    | 'free'
    | 'personal_balance'
    | 'agency_package'
    | 'individual_agent_package'
    | 'direct_payment';
  amountPaid?: number;
  transactionId?: string;
}

@Injectable()
export class ListingPaymentService {
  private readonly logger = new Logger(ListingPaymentService.name);

  constructor(
    @InjectRepository(Customer)
    private readonly customersRepository: Repository<Customer>,
    @InjectRepository(Listing)
    private readonly listingsRepository: Repository<Listing>,
    private readonly personalAccountService: PersonalAccountService,
    private readonly balanceService: BalanceService,
    private readonly agenciesService: AgenciesService,
    private readonly residentialComplexesService: ResidentialComplexesService,
    private readonly userPackageService: UserPackageService,
    private readonly listingExpirationService: ListingExpirationService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Check if user needs to pay for a listing
   * Returns payment status and options
   */
  async checkPaymentRequired(userId: string): Promise<ListingPaymentCheck> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer) {
      throw new BadRequestException('User not found');
    }

    // Check if user is part of an agency with a package
    const userAgency = await this.agenciesService.getCustomerAgency(userId);
    if (userAgency) {
      const listingBalance = await this.balanceService.getListingBalance(userAgency.id);
      const hasPackageQuota =
        !!listingBalance && listingBalance.quota > 0 && listingBalance.used < listingBalance.quota;
      const hasActivePackage = !!listingBalance && listingBalance.quota > 0;
      const remaining = listingBalance
        ? Math.max(0, listingBalance.quota - listingBalance.used)
        : 0;

      if (hasPackageQuota && remaining > 0) {
        return {
          requiresPayment: false,
          reason: 'agency_package',
          agencyListingQuota: remaining,
        };
      }

      const trialInfo = await this.agenciesService.getAgencyTrialInfo(userAgency.id);
      if (trialInfo?.trialStarted === false && !hasActivePackage) {
        return {
          requiresPayment: false,
          reason: 'blocked',
          blockedReason: 'Agency trial not started. Publish agency page to start trial.',
          blockedReasonAz:
            'Agentlik sınaq müddəti başlamayıb. Sınağı başlatmaq üçün agentlik səhifəsini dərc edin.',
        };
      }
      if (trialInfo?.trialActive && trialInfo.trialListingQuota) {
        const used = trialInfo.trialListingUsed ?? 0;
        const remainingTrial = Math.max(0, trialInfo.trialListingQuota - used);
        if (remainingTrial > 0) {
          return {
            requiresPayment: false,
            reason: 'trial',
            trialEndsAt: trialInfo.trialEndAt,
            trialRemaining: remainingTrial,
            trialQuota: trialInfo.trialListingQuota,
          };
        }
        return {
          requiresPayment: false,
          reason: 'blocked',
          blockedReason: 'Agency trial listing limit reached.',
          blockedReasonAz: 'Agentlik sınaq elan limiti bitib.',
        };
      }

      if (trialInfo?.trialExpired && (!listingBalance || listingBalance.quota === 0)) {
        return {
          requiresPayment: false,
          reason: 'blocked',
          blockedReason: 'Agency trial expired. Package required.',
          blockedReasonAz: 'Agentlik sınaq müddəti bitib. Paket tələb olunur.',
        };
      }

      // Agency exists but no quota - they can pay per listing
      const account = await this.personalAccountService.getOrCreateAccount(userId);
      return {
        requiresPayment: true,
        reason: 'payment_required',
        price: LISTING_PAYMENT_CONFIG.LISTING_PRICE,
        canPayFromBalance: Number(account.balance) >= LISTING_PAYMENT_CONFIG.LISTING_PRICE,
        currentBalance: Number(account.balance),
      };
    }

    // Residential complex owner trial check
    const complex = await this.residentialComplexesService.getByOwner(userId);
    if (complex) {
      const trialInfo = await this.residentialComplexesService.getComplexTrialInfo(complex.id);
      const activePackage = await this.userPackageService.getActivePackage(
        userId,
        PackageType.RESIDENTIAL_COMPLEX,
        complex.id,
      );
      if (trialInfo?.trialStarted === false && !activePackage) {
        return {
          requiresPayment: false,
          reason: 'blocked',
          blockedReason: 'Complex trial not started. Publish brand page to start trial.',
          blockedReasonAz:
            'Kompleks sınaq müddəti başlamayıb. Sınağı başlatmaq üçün səhifəni dərc edin.',
        };
      }
      if (trialInfo?.trialActive && trialInfo.trialListingQuota) {
        const used = trialInfo.trialListingUsed ?? 0;
        const remainingTrial = Math.max(0, trialInfo.trialListingQuota - used);
        if (remainingTrial > 0) {
          return {
            requiresPayment: false,
            reason: 'trial',
            trialEndsAt: trialInfo.trialEndAt,
            trialRemaining: remainingTrial,
            trialQuota: trialInfo.trialListingQuota,
          };
        }
        return {
          requiresPayment: false,
          reason: 'blocked',
          blockedReason: 'Complex trial listing limit reached.',
          blockedReasonAz: 'Kompleks sınaq elan limiti bitib.',
        };
      }
      if (trialInfo?.trialExpired && !activePackage) {
        return {
          requiresPayment: false,
          reason: 'blocked',
          blockedReason: 'Complex trial expired. Package required.',
          blockedReasonAz: 'Kompleks sınaq müddəti bitib. Paket tələb olunur.',
        };
      }
    }

    // Fərdi agent (individual agent): no agency, no complex – check individual agent package quota
    if (!userAgency) {
      const hasIndividualQuota = await this.balanceService.hasIndividualAgentListingQuota(userId);
      if (hasIndividualQuota) {
        const remaining = await this.balanceService.getRemainingIndividualAgentListingQuota(userId);
        return {
          requiresPayment: false,
          reason: 'individual_agent_package',
          individualAgentListingQuota: remaining,
        };
      }
    }

    // Individual user - check if they have a free listing available
    const hasFreeListingAvailable = await this.hasFreeListingAvailable(customer);

    if (hasFreeListingAvailable) {
      const expiresAt = customer.lastFreeListingAt
        ? new Date(
            customer.lastFreeListingAt.getTime() +
              LISTING_PAYMENT_CONFIG.FREE_LISTING_PERIOD_DAYS * 24 * 60 * 60 * 1000,
          )
        : null;

      return {
        requiresPayment: false,
        reason: 'free_listing',
        freeListingExpiresAt: expiresAt || undefined,
      };
    }

    // User needs to pay
    const account = await this.personalAccountService.getOrCreateAccount(userId);
    const freeListingExpiresAt = customer.lastFreeListingAt
      ? new Date(
          customer.lastFreeListingAt.getTime() +
            LISTING_PAYMENT_CONFIG.FREE_LISTING_PERIOD_DAYS * 24 * 60 * 60 * 1000,
        )
      : null;

    return {
      requiresPayment: true,
      reason: 'payment_required',
      price: LISTING_PAYMENT_CONFIG.LISTING_PRICE,
      canPayFromBalance: Number(account.balance) >= LISTING_PAYMENT_CONFIG.LISTING_PRICE,
      currentBalance: Number(account.balance),
      freeListingExpiresAt: freeListingExpiresAt || undefined,
    };
  }

  /**
   * Check if individual user has a free listing available
   * Users get 1 free listing per 30 days
   */
  private async hasFreeListingAvailable(customer: Customer): Promise<boolean> {
    // If user never used a free listing, they have one available
    if (!customer.lastFreeListingAt) {
      return true;
    }

    // Check if 30 days have passed since last free listing
    const daysSinceLastFree = this.daysBetween(customer.lastFreeListingAt, new Date());
    return daysSinceLastFree >= LISTING_PAYMENT_CONFIG.FREE_LISTING_PERIOD_DAYS;
  }

  /**
   * Process payment for a listing
   * Supports: free listing, personal balance, agency package
   */
  async processListingPayment(
    userId: string,
    paymentMethod: 'free' | 'personal_balance' | 'agency_package' | 'individual_agent_package',
  ): Promise<ListingPaymentResult> {
    const paymentCheck = await this.checkPaymentRequired(userId);

    // Free listing
    if (paymentMethod === 'free') {
      if (paymentCheck.requiresPayment) {
        throw new BadRequestException(
          'Pulsuz elan limiti bitib. Növbəti pulsuz elan üçün 30 gün gözləyin və ya ödəniş edin.',
        );
      }

      // Mark free listing as used
      if (paymentCheck.reason === 'free_listing') {
        await this.markFreeListingUsed(userId);
      }

      return {
        success: true,
        paymentMethod: 'free',
      };
    }

    // Agency package
    if (paymentMethod === 'agency_package') {
      const userAgency = await this.agenciesService.getCustomerAgency(userId);
      if (!userAgency) {
        throw new BadRequestException('Agentliyə üzv deyilsiniz');
      }

      const hasQuota = await this.balanceService.hasListingQuota(userAgency.id);
      if (!hasQuota) {
        throw new BadRequestException('Agentlik elan limiti bitib');
      }

      await this.balanceService.useListingQuota(userAgency.id);

      return {
        success: true,
        paymentMethod: 'agency_package',
      };
    }

    // Fərdi agent (individual agent) package quota
    if (paymentMethod === 'individual_agent_package') {
      const hasQuota = await this.balanceService.hasIndividualAgentListingQuota(userId);
      if (!hasQuota) {
        throw new BadRequestException(
          'Fərdi agent elan limiti bitib. Paket yeniləyin və ya balansınızdan ödəyin.',
        );
      }
      await this.balanceService.useIndividualAgentListingQuota(userId);
      return {
        success: true,
        paymentMethod: 'individual_agent_package',
      };
    }

    // Personal balance payment
    if (paymentMethod === 'personal_balance') {
      const account = await this.personalAccountService.getOrCreateAccount(userId);

      if (Number(account.balance) < LISTING_PAYMENT_CONFIG.LISTING_PRICE) {
        throw new BadRequestException(
          `Balans kifayət deyil. Mövcud: ${account.balance} AZN, Tələb olunan: ${LISTING_PAYMENT_CONFIG.LISTING_PRICE} AZN`,
        );
      }

      const transaction = await this.personalAccountService.deduct(
        userId,
        LISTING_PAYMENT_CONFIG.LISTING_PRICE,
        'Elan yerləşdirmə haqqı',
        'listing',
      );

      // Update paid listings count
      await this.customersRepository.increment({ id: userId }, 'paidListingsCount', 1);

      return {
        success: true,
        paymentMethod: 'personal_balance',
        amountPaid: LISTING_PAYMENT_CONFIG.LISTING_PRICE,
        transactionId: transaction.id,
      };
    }

    throw new BadRequestException('Yanlış ödəniş metodu');
  }

  /**
   * Mark that user has used their free listing
   */
  private async markFreeListingUsed(userId: string): Promise<void> {
    await this.customersRepository.update(userId, {
      lastFreeListingAt: new Date(),
    });
  }

  /**
   * Calculate days between two dates
   */
  private daysBetween(date1: Date, date2: Date): number {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.floor((date2.getTime() - date1.getTime()) / oneDay);
  }

  /**
   * Pay for a PAYMENT_PENDING listing (deduct from balance and publish)
   * Used when user tops up and clicks "Pay" in cabinet for approved-but-unpaid listing
   */
  async payForListing(listingId: string, userId: string): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }
    if (listing.ownerId !== userId) {
      throw new BadRequestException('Only the listing owner can pay for this listing');
    }
    if (listing.status !== ListingStatus.PAYMENT_PENDING) {
      throw new BadRequestException(
        `Listing is not awaiting payment (status: ${listing.status}). Only PAYMENT_PENDING listings can be paid.`,
      );
    }

    const account = await this.personalAccountService.getOrCreateAccount(userId);
    if (Number(account.balance) < LISTING_PAYMENT_CONFIG.LISTING_PRICE) {
      throw new BadRequestException(
        `Balans kifayət deyil. Mövcud: ${account.balance} AZN, Tələb olunan: ${LISTING_PAYMENT_CONFIG.LISTING_PRICE} AZN`,
      );
    }

    await this.personalAccountService.deduct(
      userId,
      LISTING_PAYMENT_CONFIG.LISTING_PRICE,
      `Elan yerləşdirmə haqqı (${listingId.substring(0, 8)}...)`,
      'listing',
      listingId,
    );
    await this.customersRepository.increment({ id: userId }, 'paidListingsCount', 1);

    listing.expiresAt = await this.listingExpirationService.setExpirationDate(userId);
    listing.status = ListingStatus.PUBLISHED;
    listing.publishedAt = new Date();
    return this.listingsRepository.save(listing);
  }

  /**
   * Get user's listing payment history/stats
   */
  async getUserListingPaymentStats(userId: string): Promise<{
    totalListings: number;
    paidListings: number;
    freeListingsUsed: number;
    lastFreeListingAt: Date | null;
    nextFreeListingAt: Date | null;
    canUseFreeNow: boolean;
  }> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer) {
      throw new BadRequestException('User not found');
    }

    const totalListings = await this.listingsRepository.count({
      where: { ownerId: userId },
    });

    const paidListings = customer.paidListingsCount || 0;
    const freeListingsUsed = totalListings - paidListings;

    let nextFreeListingAt: Date | null = null;
    let canUseFreeNow = true;

    if (customer.lastFreeListingAt) {
      const nextFree = new Date(
        customer.lastFreeListingAt.getTime() +
          LISTING_PAYMENT_CONFIG.FREE_LISTING_PERIOD_DAYS * 24 * 60 * 60 * 1000,
      );
      if (nextFree > new Date()) {
        nextFreeListingAt = nextFree;
        canUseFreeNow = false;
      }
    }

    return {
      totalListings,
      paidListings,
      freeListingsUsed: Math.max(0, freeListingsUsed),
      lastFreeListingAt: customer.lastFreeListingAt || null,
      nextFreeListingAt,
      canUseFreeNow,
    };
  }
}
