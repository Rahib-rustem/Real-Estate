import * as dotenv from 'dotenv';
import * as path from 'path';
import { AppDataSource as DatabaseAppDataSource } from '@apartments/database';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

/**
 * Remove all promotions from the database.
 * Use this before re-running create:promotions to get a fresh set of promotions.
 */
async function dropPromotions() {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    console.log('✅ Database connected');

    const countResult = await AppDataSource.query(
      `SELECT COUNT(*)::int AS count FROM promotions`
    );
    const count = countResult[0]?.count ?? 0;

    if (count === 0) {
      console.log('📋 No promotions found. Nothing to remove.');
      await AppDataSource.destroy();
      process.exit(0);
      return;
    }

    await AppDataSource.query(`DELETE FROM promotions`);
    console.log(`✅ Removed ${count} promotion(s) from listings.`);
    console.log('   You can now run: npm run create:promotions');

    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    process.exit(1);
  }
}

dropPromotions();
