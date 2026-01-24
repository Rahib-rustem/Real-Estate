import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ResidentialComplex, Listing } from '@apartments/database';
import { ListingStatus, ListingResponse } from '@apartments/shared';
import { ListingsService } from '../listings/listings.service';

@Injectable()
export class ResidentialComplexesService {
  constructor(
    @InjectRepository(ResidentialComplex)
    private residentialComplexesRepository: Repository<ResidentialComplex>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @Inject(forwardRef(() => ListingsService))
    private listingsService: ListingsService,
  ) {}

  async findAll(onlyActive: boolean = true): Promise<ResidentialComplex[]> {
    const query = this.residentialComplexesRepository.createQueryBuilder('complex');

    if (onlyActive) {
      query.where('complex.status = :status', { status: 'active' });
    }

    const complexes = await query
      .orderBy('complex.listingCount', 'DESC')
      .addOrderBy('complex.createdAt', 'DESC')
      .getMany();

    return complexes;
  }

  async findFeatured(cap?: number): Promise<ResidentialComplex[]> {
    const qb = this.residentialComplexesRepository
      .createQueryBuilder('complex')
      .where('complex.status = :status', { status: 'active' })
      .orderBy('complex.isFeatured', 'DESC')
      .addOrderBy('complex.listingCount', 'DESC')
      .addOrderBy('complex.viewCount', 'DESC');

    if (cap != null && cap > 0) {
      qb.take(cap);
    }
    const complexes = await qb.getMany();

    // Shuffle – each request returns different order; count is dynamic (from DB)
    return [...complexes].sort(() => Math.random() - 0.5);
  }

  async findOne(id: string): Promise<ResidentialComplex | null> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (complex) {
      // Increment view count
      await this.residentialComplexesRepository.update(id, {
        viewCount: complex.viewCount + 1,
      });
      complex.viewCount += 1;
    }

    return complex;
  }

  async getComplexListings(complexId: string): Promise<ListingResponse[]> {
    // Use query builder to load all necessary relations (same as ListingsService.findAll)
    const listings = await this.listingsRepository
      .createQueryBuilder('listing')
      .where('listing.residentialComplexId = :complexId', { complexId })
      .andWhere('listing.status = :status', { status: ListingStatus.PUBLISHED })
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect(
        'owner.agencyMemberships',
        'agencyMembership',
        'agencyMembership.isActive = :isActive',
        { isActive: true },
      )
      .leftJoinAndSelect('agencyMembership.agency', 'agency')
      .orderBy('listing.createdAt', 'DESC')
      .getMany();

    // Convert to ListingResponse using ListingsService.toResponse
    const listingResponses = await Promise.all(
      listings.map((listing) => this.listingsService.toResponse(listing)),
    );

    return listingResponses;
  }

  async updateListingCount(complexId: string): Promise<void> {
    const count = await this.listingsRepository.count({
      where: {
        residentialComplexId: complexId,
        status: ListingStatus.PUBLISHED,
      },
    });

    await this.residentialComplexesRepository.update(complexId, {
      listingCount: count,
    });
  }

  // Admin CRUD operations
  async create(data: any): Promise<ResidentialComplex> {
    const complex = this.residentialComplexesRepository.create({
      ...data,
      listingCount: 0,
      viewCount: 0,
    } as Partial<ResidentialComplex>);

    return this.residentialComplexesRepository.save(complex);
  }

  async update(id: string, data: any): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    Object.assign(complex, data);
    return await this.residentialComplexesRepository.save(complex);
  }

  async delete(id: string): Promise<void> {
    await this.residentialComplexesRepository.delete(id);
  }

  async toggleFeatured(id: string): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    complex.isFeatured = !complex.isFeatured;
    return await this.residentialComplexesRepository.save(complex);
  }

  async updateStatus(id: string, status: string): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    complex.status = status as any;
    return await this.residentialComplexesRepository.save(complex);
  }

  /**
   * Find kompleks by address matching, description pattern, or coordinates
   * Used for automatic listing association (industry standard)
   */
  async findMatchingKompleks(
    address: { city?: string; district?: string; street?: string },
    description?: string,
    coordinates?: { lat?: number; lng?: number },
  ): Promise<ResidentialComplex | null> {
    // Get all active kompleks
    const complexes = await this.residentialComplexesRepository.find({
      where: { status: 'active' },
    });

    if (complexes.length === 0) {
      return null;
    }

    // Method 1: Address matching (highest priority)
    if (address.city || address.district || address.street) {
      for (const complex of complexes) {
        // Check city match
        if (address.city && complex.city && 
            address.city.toLowerCase().trim() === complex.city.toLowerCase().trim()) {
          
          // Check district match
          if (address.district && complex.district) {
            const listingDistrict = address.district.toLowerCase().trim();
            const complexDistrict = complex.district.toLowerCase().trim();
            if (listingDistrict.includes(complexDistrict) || complexDistrict.includes(listingDistrict)) {
              // Check street/address match
              if (address.street && complex.address) {
                const listingStreet = address.street.toLowerCase().trim();
                const complexAddress = complex.address.toLowerCase().trim();
                if (listingStreet.includes(complexAddress) || complexAddress.includes(listingStreet)) {
                  return complex;
                }
              } else if (address.district && complex.district) {
                // If district matches well, return it
                return complex;
              }
            }
          } else if (address.street && complex.address) {
            // Check street/address match without district
            const listingStreet = address.street.toLowerCase().trim();
            const complexAddress = complex.address.toLowerCase().trim();
            if (listingStreet.includes(complexAddress) || complexAddress.includes(listingStreet)) {
              return complex;
            }
          }
        }
      }
    }

    // Method 2: Description pattern matching
    if (description) {
      const descriptionLower = description.toLowerCase();
      for (const complex of complexes) {
        // Check if kompleks name appears in description
        const complexName = complex.name?.toLowerCase() || '';
        const complexNameAz = complex.nameAz?.toLowerCase() || '';
        const complexNameRu = complex.nameRu?.toLowerCase() || '';
        
        if (complexName && descriptionLower.includes(complexName)) {
          return complex;
        }
        if (complexNameAz && descriptionLower.includes(complexNameAz)) {
          return complex;
        }
        if (complexNameRu && descriptionLower.includes(complexNameRu)) {
          return complex;
        }
      }
    }

    // Method 3: Coordinate-based matching (if both have coordinates)
    if (coordinates?.lat && coordinates?.lng) {
      let closestComplex: ResidentialComplex | null = null;
      let closestDistance = Infinity;
      const MAX_DISTANCE_KM = 0.5; // 500 meters radius

      for (const complex of complexes) {
        if (complex.lat && complex.lng) {
          // Calculate distance using Haversine formula
          const distance = this.calculateDistance(
            coordinates.lat,
            coordinates.lng,
            complex.lat,
            complex.lng,
          );

          if (distance < MAX_DISTANCE_KM && distance < closestDistance) {
            closestDistance = distance;
            closestComplex = complex;
          }
        }
      }

      if (closestComplex) {
        return closestComplex;
      }
    }

    return null;
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * Returns distance in kilometers
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) *
        Math.cos(this.deg2rad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in km
    return distance;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}
