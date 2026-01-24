import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBusinessApplicationsPermissions1769300000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const permissions = [
      { key: 'business_applications.read', description: 'Read business applications' },
      { key: 'business_applications.manage', description: 'Approve or reject business applications' },
    ];

    for (const permission of permissions) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("key", "description")
         VALUES ($1, $2)
         ON CONFLICT ("key") DO NOTHING`,
        [permission.key, permission.description],
      );
    }

    // Assign to super_admin role if it exists
    const superAdminRole = await queryRunner.query(
      `SELECT id FROM "roles" WHERE "name" = 'super_admin' LIMIT 1`,
    );

    if (superAdminRole.length > 0) {
      const roleId = superAdminRole[0].id;
      const allPermissions = await queryRunner.query(
        `SELECT id FROM "permissions" WHERE "key" IN ('business_applications.read', 'business_applications.manage')`,
      );

      for (const permission of allPermissions) {
        await queryRunner.query(
          `INSERT INTO "role_permissions" ("roleId", "permissionId")
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [roleId, permission.id],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "key" IN ('business_applications.read', 'business_applications.manage')`,
    );
  }
}
