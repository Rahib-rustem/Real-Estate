import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';

export class EnhanceAuditLogsTable1768000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(`
      CREATE TYPE "audit_module_enum" AS ENUM(
        'listings', 'users', 'agencies', 'admin_users', 'roles', 
        'permissions', 'transactions', 'promotions', 'locations', 
        'residential_complexes', 'support_tickets', 'system', 'other'
      );
    `);

    await queryRunner.query(`
      CREATE TYPE "audit_action_enum" AS ENUM(
        'created', 'updated', 'deleted', 'approved', 'rejected', 
        'published', 'unpublished', 'expired', 'renewed', 'edited',
        'verified', 'unverified', 'banned', 'unbanned', 
        'tier_upgraded', 'tier_downgraded', 'member_added', 
        'member_removed', 'member_approved', 'member_rejected',
        'payment_received', 'payment_failed', 'refund_processed',
        'login', 'logout', 'permission_granted', 'permission_revoked',
        'viewed', 'exported', 'imported', 'backed_up', 'restored'
      );
    `);

    await queryRunner.query(`
      CREATE TYPE "actor_type_enum" AS ENUM('admin', 'customer', 'system', 'api');
    `);

    // Add new columns
    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'module',
        type: 'enum',
        enum: [
          'listings', 'users', 'agencies', 'admin_users', 'roles',
          'permissions', 'transactions', 'promotions', 'locations',
          'residential_complexes', 'support_tickets', 'system', 'other',
        ],
        enumName: 'audit_module_enum',
        default: "'other'",
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'actor_type',
        type: 'enum',
        enum: ['admin', 'customer', 'system', 'api'],
        enumName: 'actor_type_enum',
        default: "'system'",
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'actor_name',
        type: 'varchar',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'actor_email',
        type: 'varchar',
        isNullable: true,
      }),
    );

    // Handle action column - rename old varchar to action_old, add new enum
    // Check if action column exists and what type it is using SQL query
    const actionColumnInfo = await queryRunner.query(`
      SELECT column_name, data_type, udt_name
      FROM information_schema.columns 
      WHERE table_name = 'audit_logs' 
      AND column_name = 'action'
    `);
    
    if (actionColumnInfo.length > 0) {
      const columnType = actionColumnInfo[0].data_type;
      const udtName = actionColumnInfo[0].udt_name;
      
      // If it's varchar (old format), rename it and add new enum
      if (columnType === 'character varying' || udtName === 'varchar') {
        // Rename old action column to preserve data
        await queryRunner.query(`ALTER TABLE audit_logs RENAME COLUMN action TO action_old;`);
        
        // Add new enum action column
        await queryRunner.addColumn(
          'audit_logs',
          new TableColumn({
            name: 'action',
            type: 'enum',
            enum: [
              'created', 'updated', 'deleted', 'approved', 'rejected',
              'published', 'unpublished', 'expired', 'renewed', 'edited',
              'verified', 'unverified', 'banned', 'unbanned',
              'tier_upgraded', 'tier_downgraded', 'member_added',
              'member_removed', 'member_approved', 'member_rejected',
              'payment_received', 'payment_failed', 'refund_processed',
              'login', 'logout', 'permission_granted', 'permission_revoked',
              'viewed', 'exported', 'imported', 'backed_up', 'restored',
            ],
            enumName: 'audit_action_enum',
            isNullable: true, // Allow null initially for migration
          }),
        );
      } else {
        // Action column already exists as enum or other type, skip adding it
        // This means the migration was partially run or column already exists
        console.log(`Action column already exists as ${columnType}/${udtName}, skipping addition...`);
      }
    } else {
      // Action column doesn't exist, add new enum column
      await queryRunner.addColumn(
        'audit_logs',
        new TableColumn({
          name: 'action',
          type: 'enum',
          enum: [
            'created', 'updated', 'deleted', 'approved', 'rejected',
            'published', 'unpublished', 'expired', 'renewed', 'edited',
            'verified', 'unverified', 'banned', 'unbanned',
            'tier_upgraded', 'tier_downgraded', 'member_added',
            'member_removed', 'member_approved', 'member_rejected',
            'payment_received', 'payment_failed', 'refund_processed',
            'login', 'logout', 'permission_granted', 'permission_revoked',
            'viewed', 'exported', 'imported', 'backed_up', 'restored',
          ],
          enumName: 'audit_action_enum',
          isNullable: true,
        }),
      );
    }

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'action_description',
        type: 'text',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'entity_name',
        type: 'varchar',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'changes',
        type: 'jsonb',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'ip_address',
        type: 'varchar',
        length: '45',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'user_agent',
        type: 'text',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'request_id',
        type: 'varchar',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'session_id',
        type: 'varchar',
        isNullable: true,
      }),
    );

    // Check if metadata column already exists before adding it
    const metadataColumnExists = await queryRunner.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'audit_logs' 
      AND column_name = 'metadata'
    `);
    
    if (metadataColumnExists.length === 0) {
      await queryRunner.addColumn(
        'audit_logs',
        new TableColumn({
          name: 'metadata',
          type: 'jsonb',
          isNullable: true,
        }),
      );
    }

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'success',
        type: 'boolean',
        default: true,
      }),
    );

    await queryRunner.addColumn(
      'audit_logs',
      new TableColumn({
        name: 'error_message',
        type: 'text',
        isNullable: true,
      }),
    );

    // Migrate existing data
    // Convert old action strings to new enum values
    await queryRunner.query(`
      UPDATE audit_logs 
      SET 
        module = CASE 
          WHEN entity_type = 'listing' THEN 'listings'::audit_module_enum
          WHEN entity_type = 'user' OR entity_type = 'customer' THEN 'users'::audit_module_enum
          WHEN entity_type = 'agency' THEN 'agencies'::audit_module_enum
          WHEN entity_type = 'admin' OR entity_type = 'admin_user' THEN 'admin_users'::audit_module_enum
          WHEN entity_type = 'role' THEN 'roles'::audit_module_enum
          WHEN entity_type = 'permission' THEN 'permissions'::audit_module_enum
          ELSE 'other'::audit_module_enum
        END,
        actor_type = 'admin'::actor_type_enum,
        action = CASE 
          WHEN COALESCE(action_old, '') LIKE '%approved%' THEN 'approved'::audit_action_enum
          WHEN COALESCE(action_old, '') LIKE '%rejected%' THEN 'rejected'::audit_action_enum
          WHEN COALESCE(action_old, '') LIKE '%created%' THEN 'created'::audit_action_enum
          WHEN COALESCE(action_old, '') LIKE '%updated%' THEN 'updated'::audit_action_enum
          WHEN COALESCE(action_old, '') LIKE '%deleted%' THEN 'deleted'::audit_action_enum
          ELSE 'created'::audit_action_enum
        END
      WHERE module IS NULL OR action IS NULL;
    `);
    
    // Check if action_old column exists before trying to migrate and drop it
    const actionOldExists = await queryRunner.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'audit_logs' 
      AND column_name = 'action_old'
    `);
    
    if (actionOldExists.length > 0) {
      // Make action NOT NULL after migration
      await queryRunner.query(`ALTER TABLE audit_logs ALTER COLUMN action SET NOT NULL;`);
      
      // Drop old action_old column after migration
      await queryRunner.query(`ALTER TABLE audit_logs DROP COLUMN IF EXISTS action_old;`);
    } else {
      // No action_old column, just ensure action is NOT NULL if it's nullable
      await queryRunner.query(`
        DO $$
        BEGIN
          IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'audit_logs' 
            AND column_name = 'action' 
            AND is_nullable = 'YES'
          ) THEN
            ALTER TABLE audit_logs ALTER COLUMN action SET NOT NULL;
          END IF;
        END $$;
      `);
    }

    // First, rename timestamp to created_at if it exists (to match entity)
    const timestampColumn = await queryRunner.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'audit_logs' 
      AND column_name = 'timestamp'
    `);
    
    if (timestampColumn.length > 0) {
      // Rename timestamp to created_at to match entity
      await queryRunner.query(`ALTER TABLE audit_logs RENAME COLUMN timestamp TO created_at;`);
    }
    
    // Create new indexes using created_at
    await queryRunner.createIndex(
      'audit_logs',
      new TableIndex({
        name: 'idx_audit_logs_module_created_at',
        columnNames: ['module', 'created_at'],
      }),
    );

    await queryRunner.createIndex(
      'audit_logs',
      new TableIndex({
        name: 'idx_audit_logs_actor_type_actor_id_created_at',
        columnNames: ['actor_type', 'actor_id', 'created_at'],
      }),
    );

    await queryRunner.createIndex(
      'audit_logs',
      new TableIndex({
        name: 'idx_audit_logs_action_created_at',
        columnNames: ['action', 'created_at'],
      }),
    );

    await queryRunner.createIndex(
      'audit_logs',
      new TableIndex({
        name: 'idx_audit_logs_ip_address',
        columnNames: ['ip_address'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.dropIndex('audit_logs', 'idx_audit_logs_ip_address');
    await queryRunner.dropIndex('audit_logs', 'idx_audit_logs_action_timestamp');
    await queryRunner.dropIndex('audit_logs', 'idx_audit_logs_actor_type_actor_id_timestamp');
    await queryRunner.dropIndex('audit_logs', 'idx_audit_logs_module_timestamp');

    // Drop columns
    await queryRunner.dropColumn('audit_logs', 'error_message');
    await queryRunner.dropColumn('audit_logs', 'success');
    await queryRunner.dropColumn('audit_logs', 'metadata');
    await queryRunner.dropColumn('audit_logs', 'session_id');
    await queryRunner.dropColumn('audit_logs', 'request_id');
    await queryRunner.dropColumn('audit_logs', 'user_agent');
    await queryRunner.dropColumn('audit_logs', 'ip_address');
    await queryRunner.dropColumn('audit_logs', 'changes');
    await queryRunner.dropColumn('audit_logs', 'entity_name');
    await queryRunner.dropColumn('audit_logs', 'action_description');
    // Note: action column will be reverted to varchar by dropping enum and recreating
    // For simplicity, we'll just drop the enum column
    await queryRunner.dropColumn('audit_logs', 'action');
    await queryRunner.dropColumn('audit_logs', 'actor_email');
    await queryRunner.dropColumn('audit_logs', 'actor_name');
    await queryRunner.dropColumn('audit_logs', 'actor_type');
    await queryRunner.dropColumn('audit_logs', 'module');

    // Drop enum types
    await queryRunner.query('DROP TYPE IF EXISTS "actor_type_enum"');
    await queryRunner.query('DROP TYPE IF EXISTS "audit_action_enum"');
    await queryRunner.query('DROP TYPE IF EXISTS "audit_module_enum"');
  }
}

