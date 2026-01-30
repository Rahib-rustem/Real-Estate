import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCustomerNotificationsTable1769900100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enums
    await queryRunner.query(`
      CREATE TYPE "customer_notification_type_enum" AS ENUM (
        'business_request_submitted',
        'business_request_approved',
        'business_request_rejected',
        'entity_ready_for_review',
        'entity_published',
        'entity_suspended',
        'package_purchased',
        'package_activated',
        'package_expiring_soon',
        'package_expired',
        'balance_low',
        'balance_topped_up',
        'balance_deducted',
        'listing_approved',
        'listing_rejected',
        'listing_expiring',
        'listing_expired',
        'promotion_started',
        'promotion_ended',
        'agency_join_request_approved',
        'agency_join_request_rejected',
        'agency_member_added',
        'agency_member_removed',
        'system_announcement',
        'welcome'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "customer_notification_category_enum" AS ENUM (
        'business',
        'package',
        'balance',
        'listing',
        'promotion',
        'agency',
        'system'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "customer_notification_priority_enum" AS ENUM (
        'low',
        'normal',
        'high',
        'urgent'
      )
    `);

    // Create table
    await queryRunner.query(`
      CREATE TABLE "customer_notifications" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "customer_id" uuid NOT NULL,
        "type" "customer_notification_type_enum" NOT NULL,
        "category" "customer_notification_category_enum" NOT NULL,
        "priority" "customer_notification_priority_enum" NOT NULL DEFAULT 'normal',
        "title_az" varchar NOT NULL,
        "title_ru" varchar,
        "title_en" varchar,
        "message_az" text NOT NULL,
        "message_ru" text,
        "message_en" text,
        "read" boolean NOT NULL DEFAULT false,
        "read_at" timestamptz,
        "link" varchar,
        "metadata" jsonb,
        "sms_sent" boolean NOT NULL DEFAULT false,
        "sms_sent_at" timestamptz,
        "email_sent" boolean NOT NULL DEFAULT false,
        "email_sent_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "FK_customer_notifications_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE
      )
    `);

    // Create indexes
    await queryRunner.query(`CREATE INDEX "IDX_customer_notifications_customer_id" ON "customer_notifications" ("customer_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_customer_notifications_type" ON "customer_notifications" ("type")`);
    await queryRunner.query(`CREATE INDEX "IDX_customer_notifications_category" ON "customer_notifications" ("category")`);
    await queryRunner.query(`CREATE INDEX "IDX_customer_notifications_read" ON "customer_notifications" ("read")`);
    await queryRunner.query(`CREATE INDEX "IDX_customer_notifications_created_at" ON "customer_notifications" ("created_at")`);
    await queryRunner.query(`CREATE INDEX "IDX_customer_notifications_customer_read_created" ON "customer_notifications" ("customer_id", "read", "created_at")`);
    await queryRunner.query(`CREATE INDEX "IDX_customer_notifications_customer_category_created" ON "customer_notifications" ("customer_id", "category", "created_at")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "customer_notifications"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "customer_notification_priority_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "customer_notification_category_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "customer_notification_type_enum"`);
  }
}
