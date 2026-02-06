import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePromotionPricingAndBalanceAdjustments1770200000000 implements MigrationInterface {
  name = 'CreatePromotionPricingAndBalanceAdjustments1770200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create promotion_pricing table
    await queryRunner.query(`
      CREATE TABLE "promotion_pricing" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "type" character varying NOT NULL,
        "price" decimal(10,2) NOT NULL,
        "duration_days" integer NOT NULL DEFAULT 7,
        "name_az" character varying(255) NOT NULL,
        "name_ru" character varying(255),
        "name_en" character varying(255),
        "description_az" text,
        "description_ru" text,
        "description_en" text,
        "display_order" integer NOT NULL DEFAULT 0,
        "badge_color" character varying(50),
        "is_active" boolean NOT NULL DEFAULT true,
        "discount_percent" integer NOT NULL DEFAULT 0,
        "min_quantity_for_discount" integer NOT NULL DEFAULT 1,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_by_admin_id" uuid,
        CONSTRAINT "UQ_promotion_pricing_type" UNIQUE ("type"),
        CONSTRAINT "PK_promotion_pricing" PRIMARY KEY ("id")
      )
    `);

    // Create indexes for promotion_pricing
    await queryRunner.query(`CREATE INDEX "IDX_promotion_pricing_type" ON "promotion_pricing" ("type")`);
    await queryRunner.query(`CREATE INDEX "IDX_promotion_pricing_is_active" ON "promotion_pricing" ("is_active")`);

    // Create balance_type enum
    await queryRunner.query(`
      CREATE TYPE "balance_type_enum" AS ENUM ('service', 'listing')
    `);

    // Create adjustment_type enum
    await queryRunner.query(`
      CREATE TYPE "adjustment_type_enum" AS ENUM (
        'credit', 'debit', 'refund', 'package_grant',
        'admin_grant', 'admin_deduct', 'promotion_purchase', 'expiry'
      )
    `);

    // Create balance_adjustments table
    await queryRunner.query(`
      CREATE TABLE "balance_adjustments" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "entity_type" character varying(50),
        "entity_id" uuid,
        "balance_type" "balance_type_enum" NOT NULL,
        "adjustment_type" "adjustment_type_enum" NOT NULL,
        "amount" decimal(10,2) NOT NULL,
        "balance_before" decimal(10,2) NOT NULL,
        "balance_after" decimal(10,2) NOT NULL,
        "reason" text,
        "reference_type" character varying(50),
        "reference_id" uuid,
        "admin_id" uuid,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_balance_adjustments" PRIMARY KEY ("id")
      )
    `);

    // Create indexes for balance_adjustments
    await queryRunner.query(`CREATE INDEX "IDX_balance_adjustments_user_id" ON "balance_adjustments" ("user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_balance_adjustments_user_balance_type" ON "balance_adjustments" ("user_id", "balance_type")`);
    await queryRunner.query(`CREATE INDEX "IDX_balance_adjustments_entity" ON "balance_adjustments" ("entity_type", "entity_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_balance_adjustments_created_at" ON "balance_adjustments" ("created_at")`);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "balance_adjustments"
      ADD CONSTRAINT "FK_balance_adjustments_user"
      FOREIGN KEY ("user_id") REFERENCES "customers"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "balance_adjustments"
      ADD CONSTRAINT "FK_balance_adjustments_admin"
      FOREIGN KEY ("admin_id") REFERENCES "admin_users"("id") ON DELETE SET NULL
    `);

    // Insert default promotion pricing
    await queryRunner.query(`
      INSERT INTO "promotion_pricing" ("type", "price", "duration_days", "name_az", "name_ru", "name_en", "description_az", "description_ru", "description_en", "display_order", "badge_color")
      VALUES
        ('highlight', 3, 7, 'Vurğulanmış Elan', 'Выделенное объявление', 'Highlighted Listing', 'Elanınız xüsusi fon rəngi ilə vurğulanacaq', 'Ваше объявление будет выделено специальным фоновым цветом', 'Your listing will be highlighted with a special background color', 1, '#FEF3C7'),
        ('featured', 5, 7, 'Seçilmiş Elan', 'Избранное объявление', 'Featured Listing', 'Elanınız ana səhifədə seçilmiş bölmədə görünəcək', 'Ваше объявление появится в избранном разделе на главной странице', 'Your listing will appear in the featured section on the homepage', 2, '#DBEAFE'),
        ('top_placement', 10, 7, 'Ən Yuxarı Yerləşdirmə', 'Верхнее размещение', 'Top Placement', 'Elanınız həmişə axtarış nəticələrinin yuxarısında görünəcək', 'Ваше объявление всегда будет отображаться в верхней части результатов поиска', 'Your listing will always appear at the top of search results', 3, '#FEE2E2')
    `);

    console.log('✅ Created promotion_pricing and balance_adjustments tables with default data');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    await queryRunner.query(`ALTER TABLE "balance_adjustments" DROP CONSTRAINT IF EXISTS "FK_balance_adjustments_admin"`);
    await queryRunner.query(`ALTER TABLE "balance_adjustments" DROP CONSTRAINT IF EXISTS "FK_balance_adjustments_user"`);

    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_balance_adjustments_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_balance_adjustments_entity"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_balance_adjustments_user_balance_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_balance_adjustments_user_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_promotion_pricing_is_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_promotion_pricing_type"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "balance_adjustments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "promotion_pricing"`);

    // Drop enums
    await queryRunner.query(`DROP TYPE IF EXISTS "adjustment_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "balance_type_enum"`);
  }
}
