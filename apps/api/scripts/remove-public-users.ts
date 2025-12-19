import * as dotenv from 'dotenv';
import * as path from 'path';
import { Customer, AppDataSource as DatabaseAppDataSource } from '@apartments/database';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const AppDataSource = DatabaseAppDataSource;

async function removePublicUsers() {
  try {
    await AppDataSource.initialize();
    console.log('✅ Database connected');
    
    const customerRepo = AppDataSource.getRepository(Customer);
    
    // Get count before deletion
    const countBefore = await customerRepo.count();
    console.log(`📊 Found ${countBefore} customers in database`);
    
    if (countBefore === 0) {
      console.log('ℹ️  No customers to delete');
      await AppDataSource.destroy();
      return;
    }
    
    // Delete all customers using query builder (TypeORM doesn't allow empty delete criteria)
    await customerRepo.createQueryBuilder().delete().execute();
    
    const countAfter = await customerRepo.count();
    console.log(`✅ Deleted ${countBefore - countAfter} customers`);
    console.log(`📊 Remaining customers: ${countAfter}`);
    
    await AppDataSource.destroy();
    console.log('✅ Done!');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

removePublicUsers();

