/**
 * Script to verify that personal account and business application tables exist
 * Run with: npx ts-node apps/api/scripts/verify-tables.ts
 */

import { AppDataSource } from '@apartments/database';

async function verifyTables() {
  try {
    console.log('Connecting to database...');
    await AppDataSource.initialize();
    console.log('✅ Database connected');

    const queryRunner = AppDataSource.createQueryRunner();

    // Check personal_accounts table
    const personalAccountsExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'personal_accounts'
      );
    `);

    console.log('\n📊 Table Status:');
    console.log(`personal_accounts: ${personalAccountsExists[0].exists ? '✅ EXISTS' : '❌ MISSING'}`);

    // Check personal_account_transactions table
    const transactionsExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'personal_account_transactions'
      );
    `);

    console.log(`personal_account_transactions: ${transactionsExists[0].exists ? '✅ EXISTS' : '❌ MISSING'}`);

    // Check business_applications table
    const businessAppsExists = await queryRunner.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'business_applications'
      );
    `);

    console.log(`business_applications: ${businessAppsExists[0].exists ? '✅ EXISTS' : '❌ MISSING'}`);

    // Check migrations table
    const migrations = await queryRunner.query(`
      SELECT name, timestamp 
      FROM migrations 
      WHERE name LIKE '%PersonalAccount%' OR name LIKE '%BusinessApplication%'
      ORDER BY timestamp DESC;
    `);

    console.log('\n📝 Related Migrations:');
    if (migrations.length > 0) {
      migrations.forEach((m: any) => {
        console.log(`  - ${m.name} (${new Date(parseInt(m.timestamp)).toISOString()})`);
      });
    } else {
      console.log('  No related migrations found');
    }

    await queryRunner.release();
    await AppDataSource.destroy();
    console.log('\n✅ Verification complete');
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

verifyTables();
