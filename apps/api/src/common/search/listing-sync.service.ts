import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, IsNull } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Listing } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';
import { ListingSearchService, ListingSearchDocument } from './listing-search.service';
import { SearchService } from './search.service';

import { getErrorMessage } from '../types/errors.types';
/**
 * Service to synchronize listings between PostgreSQL and Elasticsearch
 *
 * Features:
 * - Initial full sync on startup
 * - Incremental sync via cron job
 * - Real-time sync via event hooks
 * - Batch processing for efficiency
 */
@Injectable()
export class ListingSyncService implements OnModuleInit {
  private readonly logger = new Logger(ListingSyncService.name);
  private lastSyncTime: Date = new Date(0);
  private isSyncing = false;

  constructor(
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    private readonly listingSearchService: ListingSearchService,
    private readonly searchService: SearchService,
  ) {}

  async onModuleInit() {
    // Run initial sync after a delay to allow ES to be ready
    setTimeout(() => this.runInitialSync(), 10000);
  }

  /**
   * Run initial full sync of all approved listings
   */
  async runInitialSync(): Promise<void> {
    if (!this.searchService.isSearchAvailable()) {
      this.logger.warn('Elasticsearch not available, skipping initial sync');
      return;
    }

    this.logger.log('Starting initial listing sync to Elasticsearch...');

    try {
      const stats = await this.listingSearchService.getStats();

      // Only run full sync if index is empty
      if (stats && stats.documentCount > 0) {
        this.logger.log(`Index already has ${stats.documentCount} documents, skipping full sync`);
        this.lastSyncTime = new Date();
        return;
      }

      await this.fullSync();
    } catch (error: unknown) {
      this.logger.error(`Initial sync failed: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Full sync - index all approved listings
   */
  async fullSync(): Promise<{ total: number; indexed: number; failed: number }> {
    if (this.isSyncing) {
      this.logger.warn('Sync already in progress');
      return { total: 0, indexed: 0, failed: 0 };
    }

    this.isSyncing = true;
    const batchSize = 100;
    let offset = 0;
    let totalIndexed = 0;
    let totalFailed = 0;
    let total = 0;

    try {
      // Get total count
      total = await this.listingRepository.count({
        where: { status: ListingStatus.APPROVED, deletedAt: IsNull() },
      });

      this.logger.log(`Starting full sync of ${total} listings...`);

      while (offset < total) {
        const listings = await this.listingRepository.find({
          where: { status: ListingStatus.APPROVED, deletedAt: IsNull() },
          relations: ['address', 'promotions', 'residentialComplex'],
          take: batchSize,
          skip: offset,
          order: { createdAt: 'ASC' },
        });

        if (listings.length === 0) break;

        const documents = listings.map((listing) => this.mapListingToDocument(listing));
        const { success, failed } = await this.listingSearchService.bulkIndexListings(documents);

        totalIndexed += success;
        totalFailed += failed;
        offset += batchSize;

        this.logger.log(`Synced ${offset}/${total} listings...`);
      }

      this.lastSyncTime = new Date();
      this.logger.log(`Full sync complete: ${totalIndexed} indexed, ${totalFailed} failed`);

      return { total, indexed: totalIndexed, failed: totalFailed };
    } catch (error: unknown) {
      this.logger.error(`Full sync failed: ${getErrorMessage(error)}`);
      throw error;
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Incremental sync - index listings updated since last sync
   * Runs every 5 minutes
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async incrementalSync(): Promise<void> {
    if (!this.searchService.isSearchAvailable() || this.isSyncing) {
      return;
    }

    try {
      const listings = await this.listingRepository.find({
        where: {
          updatedAt: MoreThan(this.lastSyncTime),
          deletedAt: IsNull(),
        },
        relations: ['address', 'promotions', 'residentialComplex'],
        take: 500,
      });

      if (listings.length === 0) {
        return;
      }

      this.logger.log(
        `Incremental sync: ${listings.length} listings updated since ${this.lastSyncTime.toISOString()}`,
      );

      for (const listing of listings) {
        if (listing.status === 'approved') {
          const document = this.mapListingToDocument(listing);
          await this.listingSearchService.indexListing(document);
        } else {
          // Remove non-approved listings from index
          await this.listingSearchService.removeListing(listing.id);
        }
      }

      this.lastSyncTime = new Date();
    } catch (error: unknown) {
      this.logger.error(`Incremental sync failed: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Sync a single listing (for real-time updates)
   */
  async syncListing(listingId: string): Promise<boolean> {
    if (!this.searchService.isSearchAvailable()) {
      return false;
    }

    try {
      const listing = await this.listingRepository.findOne({
        where: { id: listingId },
        relations: ['address', 'promotions', 'residentialComplex'],
      });

      if (!listing) {
        await this.listingSearchService.removeListing(listingId);
        return true;
      }

      if (listing.status === 'approved' && !listing.deletedAt) {
        const document = this.mapListingToDocument(listing);
        return await this.listingSearchService.indexListing(document);
      } else {
        return await this.listingSearchService.removeListing(listingId);
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to sync listing ${listingId}: ${getErrorMessage(error)}`);
      return false;
    }
  }

  /**
   * Remove a listing from the index
   */
  async removeListing(listingId: string): Promise<boolean> {
    if (!this.searchService.isSearchAvailable()) {
      return false;
    }

    return this.listingSearchService.removeListing(listingId);
  }

  /**
   * Map a Listing entity to an Elasticsearch document
   */
  private mapListingToDocument(listing: Listing): ListingSearchDocument {
    const propertyDetails = (listing.propertyDetails as Record<string, unknown>) || {};
    const address = listing.address;
    const promotions = listing.promotions || [];
    const activePromotion = promotions.find(
      (p) => p.status === 'active' && new Date(p.endAt) > new Date(),
    );

    return {
      id: listing.id,
      title: listing.title,
      description: listing.description || '',
      price: Number(listing.price),
      propertyCategory: listing.propertyCategory,
      listingType: listing.listingType,
      ownerType: listing.ownerType,
      status: listing.status,
      ownerId: listing.ownerId,

      // Address
      city: address?.city || '',
      district: address?.district || '',
      street: address?.street || '',

      // Geo location
      location: {
        lat: address?.lat || 0,
        lon: address?.lng || 0,
      },

      // Property details
      roomCount: propertyDetails.roomCount as number | undefined,
      area: propertyDetails.area as number | undefined,
      floor: propertyDetails.floor as number | undefined,
      totalFloors: propertyDetails.totalFloors as number | undefined,
      renovationStatus: propertyDetails.renovationStatus as string | undefined,
      hasTitleDeed: propertyDetails.hasTitleDeed as boolean | undefined,
      hasMortgage: propertyDetails.hasMortgage as boolean | undefined,
      buildingType: propertyDetails.buildingType as string | undefined,

      // Timestamps
      createdAt: listing.createdAt?.toISOString(),
      publishedAt: listing.publishedAt?.toISOString(),

      // Promotions
      hasPromotion: !!activePromotion,
      promotionType: activePromotion?.type,

      // Residential complex
      residentialComplexId: listing.residentialComplexId || undefined,
      residentialComplexName: listing.residentialComplex?.name,
    };
  }

  /**
   * Get sync status
   */
  getSyncStatus(): {
    isSyncing: boolean;
    lastSyncTime: Date;
  } {
    return {
      isSyncing: this.isSyncing,
      lastSyncTime: this.lastSyncTime,
    };
  }
}
