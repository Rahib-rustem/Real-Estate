import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSettingsTaxonomyPermissions1769000000002 implements MigrationInterface {
  name = 'AddSettingsTaxonomyPermissions1769000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const permissions = [
      { key: 'settings.manage', description: 'Manage admin settings' },
      { key: 'taxonomy.manage', description: 'Manage taxonomy items' },
    ];

    for (const permission of permissions) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("key", "description")
         VALUES ($1, $2)
         ON CONFLICT ("key") DO NOTHING`,
        [permission.key, permission.description],
      );
    }

    const superAdminRole = await queryRunner.query(
      `SELECT id FROM "roles" WHERE "name" = 'super_admin' LIMIT 1`,
    );

    if (superAdminRole.length > 0) {
      const superAdminRoleId = superAdminRole[0].id;
      for (const permission of permissions) {
        await queryRunner.query(
          `INSERT INTO "role_permissions" ("role_id", "permission_id")
           SELECT $1, id FROM "permissions" WHERE "key" = $2
           ON CONFLICT DO NOTHING`,
          [superAdminRoleId, permission.key],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const permissionKeys = ['settings.manage', 'taxonomy.manage'];
    for (const key of permissionKeys) {
      await queryRunner.query(`DELETE FROM "permissions" WHERE "key" = $1`, [key]);
    }
  }
}
