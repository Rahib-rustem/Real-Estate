import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedModulePermissions1733600000000 implements MigrationInterface {
  name = 'SeedModulePermissions1733600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Insert module-based permissions
    const permissions = [
      // Moderation Queue
      { key: 'moderation_queue.read', description: 'Read moderation queue listings' },
      { key: 'moderation_queue.create', description: 'Create moderation actions' },
      { key: 'moderation_queue.update', description: 'Update moderation queue listings' },
      { key: 'moderation_queue.delete', description: 'Delete from moderation queue' },
      
      // Agencies
      { key: 'agencies.read', description: 'Read agencies' },
      { key: 'agencies.create', description: 'Create agencies' },
      { key: 'agencies.update', description: 'Update agencies' },
      { key: 'agencies.delete', description: 'Delete agencies' },
      
      // Users
      { key: 'users.read', description: 'Read users' },
      { key: 'users.create', description: 'Create users' },
      { key: 'users.update', description: 'Update users' },
      { key: 'users.delete', description: 'Delete users' },
      
      // Audit Logs
      { key: 'audit_logs.read', description: 'Read audit logs' },
      
      // Locations
      { key: 'locations.read', description: 'Read locations (cities, districts, townships)' },
      { key: 'locations.create', description: 'Create locations' },
      { key: 'locations.update', description: 'Update locations' },
      { key: 'locations.delete', description: 'Delete locations' },
      
      // Listings
      { key: 'listings.read', description: 'Read listings' },
      { key: 'listings.create', description: 'Create listings' },
      { key: 'listings.update', description: 'Update listings' },
      { key: 'listings.delete', description: 'Delete listings' },
      
      // Super Admin only
      { key: 'admin_users.manage', description: 'Manage admin users (create, edit, delete)' },
      { key: 'roles.manage', description: 'Manage roles and permissions' },
    ];

    // Insert permissions (skip if already exists)
    for (const permission of permissions) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("key", "description")
         VALUES ($1, $2)
         ON CONFLICT ("key") DO NOTHING`,
        [permission.key, permission.description],
      );
    }

    // Ensure super_admin role exists and has all permissions
    let superAdminRole = await queryRunner.query(
      `SELECT id FROM "roles" WHERE "name" = 'super_admin' LIMIT 1`,
    );

    if (superAdminRole.length === 0) {
      // Create super_admin role
      await queryRunner.query(
        `INSERT INTO "roles" ("name", "description")
         VALUES ('super_admin', 'Super Administrator with all permissions')
         RETURNING id`,
      );
      superAdminRole = await queryRunner.query(
        `SELECT id FROM "roles" WHERE "name" = 'super_admin' LIMIT 1`,
      );
    }

    const superAdminRoleId = superAdminRole[0].id;

    // Assign all permissions to super_admin role
    for (const permission of permissions) {
      await queryRunner.query(
        `INSERT INTO "role_permissions" ("role_id", "permission_id")
         SELECT $1, id FROM "permissions" WHERE "key" = $2
         ON CONFLICT DO NOTHING`,
        [superAdminRoleId, permission.key],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove module-based permissions
    const permissionKeys = [
      'moderation_queue.read',
      'moderation_queue.create',
      'moderation_queue.update',
      'moderation_queue.delete',
      'agencies.read',
      'agencies.create',
      'agencies.update',
      'agencies.delete',
      'users.read',
      'users.create',
      'users.update',
      'users.delete',
      'audit_logs.read',
      'locations.read',
      'locations.create',
      'locations.update',
      'locations.delete',
      'listings.read',
      'listings.create',
      'listings.update',
      'listings.delete',
      'admin_users.manage',
      'roles.manage',
    ];

    for (const key of permissionKeys) {
      await queryRunner.query(`DELETE FROM "permissions" WHERE "key" = $1`, [key]);
    }
  }
}

