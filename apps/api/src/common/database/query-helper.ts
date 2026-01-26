import { SelectQueryBuilder, ObjectLiteral } from 'typeorm';

/**
 * Query optimization helper for high-traffic database operations
 * Provides reusable patterns for eager loading, pagination, and performance
 */
export class QueryHelper {
  /**
   * Add standard listing relations with eager loading
   * Prevents N+1 queries when fetching listings with related data
   */
  static addListingRelations<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    alias: string = 'listing',
  ): SelectQueryBuilder<T> {
    return qb
      .leftJoinAndSelect(`${alias}.address`, 'address')
      .leftJoinAndSelect(`${alias}.media`, 'media')
      .leftJoinAndSelect(`${alias}.owner`, 'owner')
      .leftJoinAndSelect(`${alias}.promotions`, 'promotions', 'promotions.status = :promoStatus', {
        promoStatus: 'active',
      })
      .leftJoinAndSelect(`${alias}.residentialComplex`, 'residentialComplex')
      .leftJoinAndSelect('owner.agencyMemberships', 'agencyMembership', 'agencyMembership.status = :memberStatus', {
        memberStatus: 'active',
      })
      .leftJoinAndSelect('agencyMembership.agency', 'agency');
  }

  /**
   * Add optimized pagination with proper counting
   * Uses efficient query patterns for large datasets
   */
  static async paginateQuery<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ items: T[]; total: number; page: number; totalPages: number }> {
    // Ensure reasonable limits
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const safePage = Math.max(1, page);
    const offset = (safePage - 1) * safeLimit;

    // Execute count and data queries in parallel for performance
    const [items, total] = await qb
      .skip(offset)
      .take(safeLimit)
      .getManyAndCount();

    return {
      items,
      total,
      page: safePage,
      totalPages: Math.ceil(total / safeLimit),
    };
  }

  /**
   * Add soft delete filter to query
   * Excludes soft-deleted records
   */
  static excludeDeleted<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    alias: string,
  ): SelectQueryBuilder<T> {
    return qb.andWhere(`${alias}.deletedAt IS NULL`);
  }

  /**
   * Add date range filter optimized for indexed queries
   */
  static addDateRangeFilter<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    column: string,
    startDate?: Date,
    endDate?: Date,
  ): SelectQueryBuilder<T> {
    if (startDate) {
      qb.andWhere(`${column} >= :startDate`, { startDate });
    }
    if (endDate) {
      qb.andWhere(`${column} <= :endDate`, { endDate });
    }
    return qb;
  }

  /**
   * Add optimized search filter using ILIKE with pattern matching
   * Uses indexed columns when possible
   */
  static addSearchFilter<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    searchTerm: string,
    columns: string[],
  ): SelectQueryBuilder<T> {
    if (!searchTerm || searchTerm.trim().length < 2) {
      return qb;
    }

    const sanitizedSearch = searchTerm.replace(/[%_]/g, '\\$&'); // Escape special chars
    const conditions = columns.map((col, i) => `${col} ILIKE :search${i}`);
    const params: Record<string, string> = {};
    columns.forEach((_, i) => {
      params[`search${i}`] = `%${sanitizedSearch}%`;
    });

    qb.andWhere(`(${conditions.join(' OR ')})`, params);
    return qb;
  }

  /**
   * Add promotion priority ordering for listings
   * VIP > Premium > Featured > Regular
   */
  static addPromotionPriorityOrder<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    promotionAlias: string = 'promotions',
  ): SelectQueryBuilder<T> {
    return qb.addOrderBy(
      `CASE
        WHEN ${promotionAlias}.type = 'vip' AND ${promotionAlias}.status = 'active' THEN 1
        WHEN ${promotionAlias}.type = 'premium' AND ${promotionAlias}.status = 'active' THEN 2
        WHEN ${promotionAlias}.type = 'featured' AND ${promotionAlias}.status = 'active' THEN 3
        ELSE 4
      END`,
      'ASC',
    );
  }

  /**
   * Create a chunked batch processor for large operations
   * Prevents memory issues and connection exhaustion
   */
  static async processBatch<T, R>(
    items: T[],
    batchSize: number,
    processor: (batch: T[]) => Promise<R[]>,
  ): Promise<R[]> {
    const results: R[] = [];
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await processor(batch);
      results.push(...batchResults);
    }
    return results;
  }

  /**
   * Add query hints for PostgreSQL optimizer
   * Useful for complex queries that need guidance
   */
  static addQueryHints<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    hints: {
      indexScan?: string;
      seqScan?: boolean;
      parallel?: boolean;
    },
  ): SelectQueryBuilder<T> {
    // PostgreSQL doesn't support query hints directly in SQL
    // But we can use SET commands in a transaction
    // This is left as a placeholder for future optimization
    return qb;
  }
}

/**
 * Cursor-based pagination helper for infinite scroll
 * More efficient than offset-based for large datasets
 */
export interface CursorPaginationResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export class CursorPagination {
  /**
   * Encode cursor for client
   */
  static encodeCursor(id: string, timestamp: Date): string {
    return Buffer.from(JSON.stringify({ id, ts: timestamp.toISOString() })).toString('base64');
  }

  /**
   * Decode cursor from client
   */
  static decodeCursor(cursor: string): { id: string; timestamp: Date } | null {
    try {
      const decoded = JSON.parse(Buffer.from(cursor, 'base64').toString('utf8'));
      return {
        id: decoded.id,
        timestamp: new Date(decoded.ts),
      };
    } catch {
      return null;
    }
  }

  /**
   * Apply cursor-based pagination to a query
   */
  static applyCursor<T extends ObjectLiteral>(
    qb: SelectQueryBuilder<T>,
    cursor: string | null,
    idColumn: string,
    timestampColumn: string,
    limit: number = 20,
  ): SelectQueryBuilder<T> {
    if (cursor) {
      const decoded = this.decodeCursor(cursor);
      if (decoded) {
        qb.andWhere(
          `(${timestampColumn} < :cursorTs OR (${timestampColumn} = :cursorTs AND ${idColumn} < :cursorId))`,
          { cursorTs: decoded.timestamp, cursorId: decoded.id },
        );
      }
    }

    return qb
      .orderBy(timestampColumn, 'DESC')
      .addOrderBy(idColumn, 'DESC')
      .take(limit + 1); // Fetch one extra to check if there's more
  }
}
