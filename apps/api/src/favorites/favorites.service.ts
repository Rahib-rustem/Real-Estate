import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite, Listing, Customer } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private favoriteRepository: Repository<Favorite>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
  ) {}

  /**
   * Add a listing to user's favorites
   */
  async addFavorite(userId: string, listingId: string): Promise<Favorite> {
    // Check if listing exists and is published
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (listing.status !== ListingStatus.PUBLISHED) {
      throw new BadRequestException('Can only favorite published listings');
    }

    // Check if already favorited
    const existing = await this.favoriteRepository.findOne({
      where: { userId, listingId },
    });

    if (existing) {
      // Already favorited, return existing
      return existing;
    }

    // Create new favorite
    const favorite = this.favoriteRepository.create({
      userId,
      listingId,
    });

    return await this.favoriteRepository.save(favorite);
  }

  /**
   * Remove a listing from user's favorites
   */
  async removeFavorite(userId: string, listingId: string): Promise<void> {
    const favorite = await this.favoriteRepository.findOne({
      where: { userId, listingId },
    });

    if (!favorite) {
      throw new NotFoundException('Favorite not found');
    }

    await this.favoriteRepository.remove(favorite);
  }

  /**
   * Get all favorite listings for a user
   */
  async getUserFavorites(userId: string): Promise<Listing[]> {
    const favorites = await this.favoriteRepository.find({
      where: { userId },
      relations: ['listing', 'listing.address', 'listing.media', 'listing.owner'],
      order: { createdAt: 'DESC' },
    });

    // Filter out any listings that are no longer published
    return favorites
      .map((fav) => fav.listing)
      .filter((listing) => listing.status === ListingStatus.PUBLISHED);
  }

  /**
   * Check if a listing is favorited by a user
   */
  async isFavorited(userId: string, listingId: string): Promise<boolean> {
    const favorite = await this.favoriteRepository.findOne({
      where: { userId, listingId },
    });

    return !!favorite;
  }

  /**
   * Get favorite count for a listing
   */
  async getFavoriteCount(listingId: string): Promise<number> {
    return await this.favoriteRepository.count({
      where: { listingId },
    });
  }

  /**
   * Get multiple listing favorite statuses for a user (bulk check)
   */
  async areFavorited(userId: string, listingIds: string[]): Promise<{ [listingId: string]: boolean }> {
    const favorites = await this.favoriteRepository.find({
      where: { userId },
      select: ['listingId'],
    });

    const favoritedIds = new Set(favorites.map((fav) => fav.listingId));

    const result: { [listingId: string]: boolean } = {};
    listingIds.forEach((id) => {
      result[id] = favoritedIds.has(id);
    });

    return result;
  }
}
