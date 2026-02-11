import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

/**
 * Fərdi agent package support:
 * - Add 'individual_agent' to package_type_enum (packages, user_packages, service_balances)
 * - Add 'trial' to package_tier_enum (Pulsuz Sınaq)
 * - Create individual_agent_listing_balances table for user-level listing quota
 */
export class AddIndividualAgentPackageAndQuota1770500000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "package_type_enum" ADD VALUE IF NOT EXISTS 'individual_agent'
    `);
    await queryRunner.query(`
      ALTER TYPE "package_tier_enum" ADD VALUE IF NOT EXISTS 'trial'
    `);

    await queryRunner.createTable(
      new Table({
        name: 'individual_agent_listing_balances',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          { name: 'user_id', type: 'uuid' },
          { name: 'quota', type: 'int', default: 0 },
          { name: 'used', type: 'int', default: 0 },
          { name: 'last_updated', type: 'timestamptz', default: 'CURRENT_TIMESTAMP' },
          { name: 'created_at', type: 'timestamptz', default: 'CURRENT_TIMESTAMP' },
          { name: 'updated_at', type: 'timestamptz', default: 'CURRENT_TIMESTAMP' },
        ],
        foreignKeys: [
          {
            columnNames: ['user_id'],
            referencedTableName: 'customers',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );
    await queryRunner.createIndex(
      'individual_agent_listing_balances',
      new TableIndex({ name: 'IDX_individual_agent_listing_balances_user_id', columnNames: ['user_id'], isUnique: true }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('individual_agent_listing_balances', true);
    // Postgres does not support removing enum values easily; leave enum values
  }
}
