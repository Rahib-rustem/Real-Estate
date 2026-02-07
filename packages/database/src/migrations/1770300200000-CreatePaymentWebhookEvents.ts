import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePaymentWebhookEvents1770300200000 implements MigrationInterface {
  name = 'CreatePaymentWebhookEvents1770300200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "payment_webhook_events" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "provider" varchar(50) NOT NULL,
        "event_id" varchar NOT NULL,
        "event_type" varchar NOT NULL,
        "payload" jsonb NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'received',
        "error" text,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "processed_at" TIMESTAMPTZ,
        CONSTRAINT "PK_payment_webhook_events" PRIMARY KEY ("id")
      );
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_payment_webhook_events_provider_event" 
      ON "payment_webhook_events" ("provider", "event_id");
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_payment_webhook_events_provider_status" 
      ON "payment_webhook_events" ("provider", "status");
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_payment_webhook_events_created_at" 
      ON "payment_webhook_events" ("created_at");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payment_webhook_events_created_at";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payment_webhook_events_provider_status";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payment_webhook_events_provider_event";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "payment_webhook_events";`);
  }
}
