/**
 * Test Package System Script
 * 
 * This script tests the package system without requiring the API server to be running.
 * It directly tests the services and database.
 * 
 * Usage: npx ts-node apps/api/scripts/test-packages.ts
 */

import { AppDataSource } from '@apartments/database';
import { Package, PackageType, PackageTier } from '@apartments/database';
import { PackagesService } from '../src/packages/packages.service';
import { getRepositoryToken } from '@nestjs/typeorm';

async function testPackages() {
  console.log('🧪 Starting Package System Tests...\n');

  try {
    // Initialize database connection
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('✅ Database connected\n');
    }

    const packageRepository = AppDataSource.getRepository(Package);

    // Test 1: Verify packages exist
    console.log('📦 Test 1: Verify packages exist');
    const allPackages = await packageRepository.find({
      where: { isActive: true },
      order: { type: 'ASC', tier: 'ASC' },
    });
    console.log(`   Found ${allPackages.length} active packages`);
    
    if (allPackages.length !== 8) {
      console.log(`   ❌ Expected 8 packages, found ${allPackages.length}`);
    } else {
      console.log('   ✅ All 8 packages found\n');
    }

    // Test 2: Verify Residential Complex packages
    console.log('🏢 Test 2: Verify Residential Complex packages');
    const residentialPackages = await packageRepository.find({
      where: { type: PackageType.RESIDENTIAL_COMPLEX, isActive: true },
      order: { tier: 'ASC' },
    });
    console.log(`   Found ${residentialPackages.length} residential complex packages`);
    
    const expectedResidentialTiers = [PackageTier.BASIC, PackageTier.SILVER, PackageTier.GOLD, PackageTier.PLATINUM];
    const foundTiers = residentialPackages.map(p => p.tier);
    const missingTiers = expectedResidentialTiers.filter(t => !foundTiers.includes(t));
    
    if (missingTiers.length > 0) {
      console.log(`   ❌ Missing tiers: ${missingTiers.join(', ')}`);
    } else {
      console.log('   ✅ All residential complex tiers present');
    }
    
    // Verify pricing
    const basic = residentialPackages.find(p => p.tier === PackageTier.BASIC);
    const silver = residentialPackages.find(p => p.tier === PackageTier.SILVER);
    const gold = residentialPackages.find(p => p.tier === PackageTier.GOLD);
    const platinum = residentialPackages.find(p => p.tier === PackageTier.PLATINUM);
    
    console.log('   Package details:');
    if (basic) {
      console.log(`     Basic: ${basic.price} AZN, ${basic.serviceBalance} AZN balance, ${basic.discountPercent}% discount`);
    }
    if (silver) {
      console.log(`     Silver: ${silver.price} AZN, ${silver.serviceBalance} AZN balance, ${silver.discountPercent}% discount`);
    }
    if (gold) {
      console.log(`     Gold: ${gold.price} AZN, ${gold.serviceBalance} AZN balance, ${gold.discountPercent}% discount`);
    }
    if (platinum) {
      console.log(`     Platinum: ${platinum.price} AZN, ${platinum.serviceBalance} AZN balance, ${platinum.discountPercent}% discount`);
    }
    console.log('');

    // Test 3: Verify Agency packages
    console.log('🏪 Test 3: Verify Agency packages');
    const agencyPackages = await packageRepository.find({
      where: { type: PackageType.AGENCY, isActive: true },
      order: { tier: 'ASC' },
    });
    console.log(`   Found ${agencyPackages.length} agency packages`);
    
    const expectedAgencyTiers = [PackageTier.BASIC, PackageTier.SILVER, PackageTier.GOLD, PackageTier.PLATINUM];
    const foundAgencyTiers = agencyPackages.map(p => p.tier);
    const missingAgencyTiers = expectedAgencyTiers.filter(t => !foundAgencyTiers.includes(t));
    
    if (missingAgencyTiers.length > 0) {
      console.log(`   ❌ Missing tiers: ${missingAgencyTiers.join(', ')}`);
    } else {
      console.log('   ✅ All agency tiers present');
    }
    
    // Verify pricing and listing balance
    const agencyBasic = agencyPackages.find(p => p.tier === PackageTier.BASIC);
    const agencySilver = agencyPackages.find(p => p.tier === PackageTier.SILVER);
    const agencyGold = agencyPackages.find(p => p.tier === PackageTier.GOLD);
    const agencyPlatinum = agencyPackages.find(p => p.tier === PackageTier.PLATINUM);
    
    console.log('   Package details:');
    if (agencyBasic) {
      console.log(`     Basic: ${agencyBasic.price} AZN, ${agencyBasic.serviceBalance} AZN balance, ${agencyBasic.listingBalance || 0} listings, ${agencyBasic.discountPercent}% discount`);
    }
    if (agencySilver) {
      console.log(`     Silver: ${agencySilver.price} AZN, ${agencySilver.serviceBalance} AZN balance, ${agencySilver.listingBalance || 0} listings, ${agencySilver.discountPercent}% discount`);
    }
    if (agencyGold) {
      console.log(`     Gold: ${agencyGold.price} AZN, ${agencyGold.serviceBalance} AZN balance, ${agencyGold.listingBalance || 0} listings, ${agencyGold.discountPercent}% discount`);
    }
    if (agencyPlatinum) {
      console.log(`     Platinum: ${agencyPlatinum.price} AZN, ${agencyPlatinum.serviceBalance} AZN balance, ${agencyPlatinum.listingBalance || 0} listings, ${agencyPlatinum.discountPercent}% discount`);
    }
    console.log('');

    // Test 4: Verify package structure
    console.log('🔍 Test 4: Verify package structure');
    const samplePackage = allPackages[0];
    const requiredFields = ['id', 'type', 'tier', 'name', 'nameAz', 'price', 'durationDays', 'serviceBalance', 'discountPercent', 'isActive'];
    const missingFields = requiredFields.filter(field => !(field in samplePackage));
    
    if (missingFields.length > 0) {
      console.log(`   ❌ Missing fields: ${missingFields.join(', ')}`);
    } else {
      console.log('   ✅ All required fields present');
    }
    console.log('');

    // Test 5: Verify pricing consistency
    console.log('💰 Test 5: Verify pricing consistency');
    let pricingErrors = 0;
    
    // Residential Complex pricing
    if (basic && Number(basic.price) !== 600) {
      console.log(`   ❌ Basic package price should be 600, found ${basic.price}`);
      pricingErrors++;
    }
    if (silver && Number(silver.price) !== 1000) {
      console.log(`   ❌ Silver package price should be 1000, found ${silver.price}`);
      pricingErrors++;
    }
    if (gold && Number(gold.price) !== 1400) {
      console.log(`   ❌ Gold package price should be 1400, found ${gold.price}`);
      pricingErrors++;
    }
    if (platinum && Number(platinum.price) !== 1800) {
      console.log(`   ❌ Platinum package price should be 1800, found ${platinum.price}`);
      pricingErrors++;
    }
    
    // Agency pricing
    if (agencyBasic && Number(agencyBasic.price) !== 300) {
      console.log(`   ❌ Agency Basic package price should be 300, found ${agencyBasic.price}`);
      pricingErrors++;
    }
    if (agencySilver && Number(agencySilver.price) !== 500) {
      console.log(`   ❌ Agency Silver package price should be 500, found ${agencySilver.price}`);
      pricingErrors++;
    }
    if (agencyGold && Number(agencyGold.price) !== 1000) {
      console.log(`   ❌ Agency Gold package price should be 1000, found ${agencyGold.price}`);
      pricingErrors++;
    }
    if (agencyPlatinum && Number(agencyPlatinum.price) !== 1500) {
      console.log(`   ❌ Agency Platinum package price should be 1500, found ${agencyPlatinum.price}`);
      pricingErrors++;
    }
    
    if (pricingErrors === 0) {
      console.log('   ✅ All pricing is correct');
    }
    console.log('');

    // Test 6: Verify discount percentages
    console.log('🎯 Test 6: Verify discount percentages');
    const expectedDiscounts = {
      [PackageTier.BASIC]: 0,
      [PackageTier.SILVER]: residentialPackages.find(p => p.tier === PackageTier.SILVER)?.type === PackageType.RESIDENTIAL_COMPLEX ? 10 : 0,
      [PackageTier.GOLD]: 15,
      [PackageTier.PLATINUM]: residentialPackages.find(p => p.tier === PackageTier.PLATINUM)?.type === PackageType.RESIDENTIAL_COMPLEX ? 20 : 15,
    };
    
    let discountErrors = 0;
    for (const pkg of allPackages) {
      const expectedDiscount = pkg.type === PackageType.RESIDENTIAL_COMPLEX 
        ? (pkg.tier === PackageTier.SILVER ? 10 : pkg.tier === PackageTier.GOLD ? 15 : pkg.tier === PackageTier.PLATINUM ? 20 : 0)
        : (pkg.tier === PackageTier.GOLD ? 10 : pkg.tier === PackageTier.PLATINUM ? 15 : 0);
      
      if (pkg.discountPercent !== expectedDiscount) {
        console.log(`   ❌ ${pkg.type} ${pkg.tier} discount should be ${expectedDiscount}%, found ${pkg.discountPercent}%`);
        discountErrors++;
      }
    }
    
    if (discountErrors === 0) {
      console.log('   ✅ All discount percentages are correct');
    }
    console.log('');

    // Summary
    console.log('📊 Test Summary:');
    console.log(`   Total packages: ${allPackages.length}`);
    console.log(`   Residential Complex packages: ${residentialPackages.length}`);
    console.log(`   Agency packages: ${agencyPackages.length}`);
    console.log(`   Pricing errors: ${pricingErrors}`);
    console.log(`   Discount errors: ${discountErrors}`);
    console.log('');
    
    if (allPackages.length === 8 && pricingErrors === 0 && discountErrors === 0) {
      console.log('✅ All tests passed!');
    } else {
      console.log('⚠️  Some tests failed. Please review the output above.');
    }

  } catch (error) {
    console.error('❌ Error during testing:', error);
    throw error;
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('\n✅ Database connection closed');
    }
  }
}

// Run if executed directly
if (require.main === module) {
  testPackages()
    .then(() => {
      console.log('\n✅ Test script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Test script failed:', error);
      process.exit(1);
    });
}

export { testPackages };
