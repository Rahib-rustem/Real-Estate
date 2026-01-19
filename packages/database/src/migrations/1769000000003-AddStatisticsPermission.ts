import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddStatisticsPermission1769000000003 implements MigrationInterface {
  name = 'AddStatisticsPermission1769000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "permissions" ("key", "description")
       VALUES ($1, $2)
       ON CONFLICT ("key") DO NOTHING`,
      ['statistics.read', 'Read statistics dashboard'],
    );

    const [superAdminRole] = await queryRunner.query(
      `SELECT id FROM "roles" WHERE "name" = 'super_admin' LIMIT 1`,
    );

    if (superAdminRole?.id) {
      await queryRunner.query(
        `INSERT INTO "role_permissions" ("role_id", "permission_id")
         SELECT $1, id FROM "permissions" WHERE "key" = $2
         ON CONFLICT DO NOTHING`,
        [superAdminRole.id, 'statistics.read'],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "role_permissions"
       WHERE "permission_id" IN (
         SELECT id FROM "permissions" WHERE "key" = $1
       )`,
      ['statistics.read'],
    );

    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "key" = $1`,
      ['statistics.read'],
    );
  }
}
