import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateNewsletterSubscribersTable1736000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'newsletter_subscribers',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'email',
            type: 'varchar',
            length: '255',
            isUnique: true,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'unsubscribed_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'subscription_source',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'verification_token',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'is_verified',
            type: 'boolean',
            default: false,
          },
          {
            name: 'verified_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex(
      'newsletter_subscribers',
      new TableIndex({
        name: 'idx_newsletter_subscribers_email',
        columnNames: ['email'],
      }),
    );

    await queryRunner.createIndex(
      'newsletter_subscribers',
      new TableIndex({
        name: 'idx_newsletter_subscribers_is_active',
        columnNames: ['is_active'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('newsletter_subscribers', 'idx_newsletter_subscribers_is_active');
    await queryRunner.dropIndex('newsletter_subscribers', 'idx_newsletter_subscribers_email');
    await queryRunner.dropTable('newsletter_subscribers');
  }
}

