import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreatePackageSystemTables1769195000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types (only if they don't exist)
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "package_type_enum" AS ENUM('residential_complex', 'agency');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "package_tier_enum" AS ENUM('basic', 'silver', 'gold', 'platinum');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "user_package_status_enum" AS ENUM('pending', 'active', 'expired', 'cancelled');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Create packages table
    await queryRunner.createTable(
      new Table({
        name: 'packages',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'type',
            type: 'enum',
            enumName: 'package_type_enum',
          },
          {
            name: 'tier',
            type: 'enum',
            enumName: 'package_tier_enum',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'name_az',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'price',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'duration_days',
            type: 'int',
          },
          {
            name: 'service_balance',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'listing_balance',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'discount_percent',
            type: 'int',
            default: 0,
          },
          {
            name: 'features',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'description_az',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create indexes for packages
    await queryRunner.createIndex(
      'packages',
      new TableIndex({
        name: 'idx_packages_type_tier',
        columnNames: ['type', 'tier'],
      }),
    );

    await queryRunner.createIndex(
      'packages',
      new TableIndex({
        name: 'idx_packages_is_active_type',
        columnNames: ['is_active', 'type'],
      }),
    );

    // Create user_packages table
    await queryRunner.createTable(
      new Table({
        name: 'user_packages',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'user_id',
            type: 'uuid',
          },
          {
            name: 'package_id',
            type: 'uuid',
          },
          {
            name: 'entity_type',
            type: 'enum',
            enumName: 'package_type_enum',
          },
          {
            name: 'entity_id',
            type: 'uuid',
          },
          {
            name: 'start_date',
            type: 'timestamptz',
          },
          {
            name: 'end_date',
            type: 'timestamptz',
          },
          {
            name: 'status',
            type: 'enum',
            enumName: 'user_package_status_enum',
            default: "'pending'",
          },
          {
            name: 'service_balance_initial',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'listing_balance_initial',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'payment_ref',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'activated_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'expired_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create foreign keys for user_packages
    await queryRunner.createForeignKey(
      'user_packages',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'user_packages',
      new TableForeignKey({
        columnNames: ['package_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'packages',
        onDelete: 'RESTRICT',
      }),
    );

    // Create indexes for user_packages
    await queryRunner.createIndex(
      'user_packages',
      new TableIndex({
        name: 'idx_user_packages_user_status',
        columnNames: ['user_id', 'status'],
      }),
    );

    await queryRunner.createIndex(
      'user_packages',
      new TableIndex({
        name: 'idx_user_packages_entity',
        columnNames: ['entity_type', 'entity_id', 'status'],
      }),
    );

    await queryRunner.createIndex(
      'user_packages',
      new TableIndex({
        name: 'idx_user_packages_end_date_status',
        columnNames: ['end_date', 'status'],
      }),
    );

    // Create service_balances table
    await queryRunner.createTable(
      new Table({
        name: 'service_balances',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'user_id',
            type: 'uuid',
          },
          {
            name: 'entity_type',
            type: 'enum',
            enumName: 'package_type_enum',
          },
          {
            name: 'entity_id',
            type: 'uuid',
          },
          {
            name: 'balance',
            type: 'decimal',
            precision: 10,
            scale: 2,
            default: 0,
          },
          {
            name: 'last_updated',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create unique index for service_balances
    await queryRunner.createIndex(
      'service_balances',
      new TableIndex({
        name: 'idx_service_balances_unique',
        columnNames: ['user_id', 'entity_type', 'entity_id'],
        isUnique: true,
      }),
    );

    // Create foreign key for service_balances
    await queryRunner.createForeignKey(
      'service_balances',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'CASCADE',
      }),
    );

    // Create listing_balances table
    await queryRunner.createTable(
      new Table({
        name: 'listing_balances',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'agency_id',
            type: 'uuid',
          },
          {
            name: 'quota',
            type: 'int',
            default: 0,
          },
          {
            name: 'used',
            type: 'int',
            default: 0,
          },
          {
            name: 'last_updated',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create unique index for listing_balances
    await queryRunner.createIndex(
      'listing_balances',
      new TableIndex({
        name: 'idx_listing_balances_agency_unique',
        columnNames: ['agency_id'],
        isUnique: true,
      }),
    );

    // Create foreign key for listing_balances
    await queryRunner.createForeignKey(
      'listing_balances',
      new TableForeignKey({
        columnNames: ['agency_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'agencies',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    await queryRunner.dropForeignKey('listing_balances', 'FK_listing_balances_agency_id');
    await queryRunner.dropForeignKey('service_balances', 'FK_service_balances_user_id');
    await queryRunner.dropForeignKey('user_packages', 'FK_user_packages_package_id');
    await queryRunner.dropForeignKey('user_packages', 'FK_user_packages_user_id');

    // Drop tables
    await queryRunner.dropTable('listing_balances');
    await queryRunner.dropTable('service_balances');
    await queryRunner.dropTable('user_packages');
    await queryRunner.dropTable('packages');

    // Drop enum types
    await queryRunner.query(`DROP TYPE IF EXISTS "user_package_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "package_tier_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "package_type_enum"`);
  }
}
