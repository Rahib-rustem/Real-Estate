import * as dotenv from 'dotenv';
import * as path from 'path';
import { Agency, AppDataSource as DatabaseAppDataSource } from '@apartments/database';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function checkAgencies() {
  try {
    await DatabaseAppDataSource.initialize();
    console.log('✅ Database connected');

    const agencyRepo = DatabaseAppDataSource.getRepository(Agency);
    
    // Count all agencies
    const totalCount = await agencyRepo.count();
    console.log(`\n📊 Total agencies in database: ${totalCount}`);
    
    // Count active agencies
    const activeCount = await agencyRepo.count({ where: { isActive: true } });
    console.log(`📊 Active agencies: ${activeCount}`);
    
    // Count inactive agencies
    const inactiveCount = await agencyRepo.count({ where: { isActive: false } });
    console.log(`📊 Inactive agencies: ${inactiveCount}`);
    
    // Get first 5 agencies
    const agencies = await agencyRepo.find({
      take: 5,
      order: { createdAt: 'DESC' },
    });
    
    if (agencies.length > 0) {
      console.log(`\n📋 First ${agencies.length} agencies:`);
      agencies.forEach((agency, index) => {
        console.log(`\n${index + 1}. ${agency.name}`);
        console.log(`   ID: ${agency.id}`);
        console.log(`   Active: ${agency.isActive}`);
        console.log(`   Created: ${agency.createdAt}`);
        console.log(`   Logo: ${agency.logoUrl ? 'Yes' : 'No'}`);
        console.log(`   Banner: ${agency.bannerUrl ? 'Yes' : 'No'}`);
        console.log(`   Address: ${agency.address || 'N/A'}`);
      });
    } else {
      console.log('\n❌ No agencies found in database!');
    }
    
    await DatabaseAppDataSource.destroy();
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkAgencies();

