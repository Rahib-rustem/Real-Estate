import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Drop all listings from the database
 * This will cascade delete related records in:
 * - media (ON DELETE CASCADE)
 * - promotions (ON DELETE CASCADE)
 * - favorites (ON DELETE CASCADE)
 */
export class DropAllListings1769600000000 implements MigrationInterface {
  name = 'DropAllListings1769600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Delete all listings - cascades will handle related records
    await queryRunner.query(`DELETE FROM "listings"`);
    
    console.log('✅ All listings have been deleted');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Cannot restore deleted listings - this is a destructive migration
    // If you need to restore, you would need a backup
    console.warn('⚠️  Cannot restore deleted listings. This migration is irreversible without a backup.');
  }
}
