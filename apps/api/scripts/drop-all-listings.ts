import * as dotenv from 'dotenv';
import * as path from 'path';
import { AppDataSource as DatabaseAppDataSource } from '@apartments/database';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

async function dropAllListings() {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    console.log('✅ Database connected');

    // Delete all listings - this will cascade delete related records
    const result = await AppDataSource.query(`DELETE FROM "listings"`);
    
    console.log('✅ All listings have been deleted');
    console.log('   (Related media, promotions, and favorites were also deleted via CASCADE)');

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

dropAllListings();
