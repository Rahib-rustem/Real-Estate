import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBusinessApplicationsPermissions1769300000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const permissions = [
      { key: 'business_applications.read', description: 'Read business applications' },
      { key: 'business_applications.manage', description: 'Approve or reject business applications' },
    ];

    // Insert permissions (idempotent)
    for (const permission of permissions) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("key", "description")
         VALUES ($1, $2)
         ON CONFLICT ("key") DO NOTHING`,
        [permission.key, permission.description],
      );
    }

    // Assign to super_admin role if it exists
    try {
      const superAdminRole = await queryRunner.query(
        `SELECT id FROM "roles" WHERE "name" = 'super_admin' LIMIT 1`,
      );

      if (superAdminRole && superAdminRole.length > 0) {
        const roleId = superAdminRole[0].id;
        const allPermissions = await queryRunner.query(
          `SELECT id FROM "permissions" WHERE "key" IN ('business_applications.read', 'business_applications.manage')`,
        );

        // Check if role_permissions table has a primary key constraint
        // If it does, use ON CONFLICT on the primary key columns
        for (const permission of allPermissions) {
          try {
            await queryRunner.query(
              `INSERT INTO "role_permissions" ("role_id", "permission_id")
               VALUES ($1, $2)
               ON CONFLICT ("role_id", "permission_id") DO NOTHING`,
              [roleId, permission.id],
            );
          } catch (err: any) {
            // If ON CONFLICT doesn't work, check if record exists first
            const existing = await queryRunner.query(
              `SELECT 1 FROM "role_permissions" WHERE "role_id" = $1 AND "permission_id" = $2 LIMIT 1`,
              [roleId, permission.id],
            );
            if (!existing || existing.length === 0) {
              await queryRunner.query(
                `INSERT INTO "role_permissions" ("role_id", "permission_id")
                 VALUES ($1, $2)`,
                [roleId, permission.id],
              );
            }
          }
        }
      }
    } catch (err: any) {
      // Log but don't fail migration if role assignment fails
      console.warn('Failed to assign permissions to super_admin role:', err?.message);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "key" IN ('business_applications.read', 'business_applications.manage')`,
    );
  }
}
