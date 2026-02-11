/**
 * Seed Packages Script
 * 
 * This script initializes the package system with pre-configured packages
 * matching bina.az pricing and features.
 * 
 * Usage: npm run ts-node apps/api/scripts/seed-packages.ts
 */

import { AppDataSource } from '@apartments/database';
import { Package, PackageType, PackageTier } from '@apartments/database';

const PACKAGE_DEFINITIONS = {
  residential_complex: [
    {
      tier: PackageTier.BASIC,
      name: 'Basic Package',
      nameAz: 'Əsas Paket',
      price: 600,
      durationDays: 30,
      serviceBalance: 300,
      discountPercent: 0,
      features: [
        'Branded page in Residential Complexes section',
        '"Kompleks" badge on listing cards',
        'Agency page in Agencies section',
        'Dedicated row in search results',
        'Personal support service',
      ],
      description: 'Basic package for residential complexes',
      descriptionAz: 'Yaşayış kompleksləri üçün əsas paket',
    },
    {
      tier: PackageTier.SILVER,
      name: 'Silver Package',
      nameAz: 'Gümüş Paket',
      price: 1000,
      durationDays: 30,
      serviceBalance: 600,
      discountPercent: 10,
      features: [
        'Branded page in Residential Complexes section',
        '"Kompleks" badge on listing cards',
        'Agency page in Agencies section',
        'Dedicated row in search results',
        '10% discount on paid services',
        'Personal support service',
      ],
      description: 'Silver package for residential complexes with 10% discount',
      descriptionAz: 'Yaşayış kompleksləri üçün 10% endirimli gümüş paket',
    },
    {
      tier: PackageTier.GOLD,
      name: 'Gold Package',
      nameAz: 'Qızıl Paket',
      price: 1400,
      durationDays: 30,
      serviceBalance: 1000,
      discountPercent: 15,
      features: [
        'Branded page in Residential Complexes section',
        '"Kompleks" badge on listing cards',
        'Agency page in Agencies section',
        'Dedicated row in search results',
        '15% discount on paid services',
        'Personal support service',
      ],
      description: 'Gold package for residential complexes with 15% discount',
      descriptionAz: 'Yaşayış kompleksləri üçün 15% endirimli qızıl paket',
    },
    {
      tier: PackageTier.PLATINUM,
      name: 'Platinum Package',
      nameAz: 'Platin Paket',
      price: 1800,
      durationDays: 30,
      serviceBalance: 1500,
      discountPercent: 20,
      features: [
        'Branded page in Residential Complexes section',
        '"Kompleks" badge on listing cards',
        'Agency page in Agencies section',
        'Dedicated row in search results',
        '20% discount on paid services',
        'Personal support service',
      ],
      description: 'Platinum package for residential complexes with 20% discount',
      descriptionAz: 'Yaşayış kompleksləri üçün 20% endirimli platin paket',
    },
  ],
  agency: [
    {
      tier: PackageTier.BASIC,
      name: 'Basic Package',
      nameAz: 'Əsas Paket',
      price: 300,
      durationDays: 30,
      serviceBalance: 150,
      listingBalance: 75,
      discountPercent: 0,
      features: [
        'Branded page in Agencies section',
        '"Agentlik" badge on listing cards',
        'Personal support service',
      ],
      description: 'Basic package for agencies',
      descriptionAz: 'Agentliklər üçün əsas paket',
    },
    {
      tier: PackageTier.SILVER,
      name: 'Silver Package',
      nameAz: 'Gümüş Paket',
      price: 500,
      durationDays: 30,
      serviceBalance: 250,
      listingBalance: 150,
      discountPercent: 0,
      features: [
        'Branded page in Agencies section',
        '"Agentlik" badge on listing cards',
        'More listings included',
        'Personal support service',
      ],
      description: 'Silver package for agencies with more listings',
      descriptionAz: 'Agentliklər üçün daha çox elanlı gümüş paket',
    },
    {
      tier: PackageTier.GOLD,
      name: 'Gold Package',
      nameAz: 'Qızıl Paket',
      price: 1000,
      durationDays: 30,
      serviceBalance: 500,
      listingBalance: 400,
      discountPercent: 10,
      features: [
        'Branded page in Agencies section',
        '"Agentlik" badge on listing cards',
        '10% discount on paid services',
        'Personal support service',
      ],
      description: 'Gold package for agencies with 10% discount',
      descriptionAz: 'Agentliklər üçün 10% endirimli qızıl paket',
    },
    {
      tier: PackageTier.PLATINUM,
      name: 'Platinum Package',
      nameAz: 'Platin Paket',
      price: 1500,
      durationDays: 30,
      serviceBalance: 1000,
      listingBalance: 500,
      discountPercent: 15,
      features: [
        'Branded page in Agencies section',
        '"Agentlik" badge on listing cards',
        '15% discount on paid services',
        'Personal support service',
      ],
      description: 'Platinum package for agencies with 15% discount',
      descriptionAz: 'Agentliklər üçün 15% endirimli platin paket',
    },
  ],
  individual_agent: [
    {
      tier: PackageTier.TRIAL,
      name: 'Free Trial',
      nameAz: 'Pulsuz Sınaq',
      price: 0,
      durationDays: 10,
      serviceBalance: 0,
      listingBalance: 5,
      discountPercent: 0,
      features: ['Elan kvotası (Vasitəçi kimi)', 'Promosiyalar üçün şəxsi balans'],
      description: 'Free trial for individual agents',
      descriptionAz: 'Fərdi agentlər üçün pulsuz sınaq',
    },
    {
      tier: PackageTier.BASIC,
      name: 'Basic Package',
      nameAz: 'Əsas Paket',
      price: 30,
      durationDays: 30,
      serviceBalance: 0,
      listingBalance: 15,
      discountPercent: 0,
      features: ['Elan kvotası', 'Vasitəçi (agent) kimi elan yerləşdirmə'],
      description: 'Basic package for individual agents',
      descriptionAz: 'Fərdi agentlər üçün əsas paket',
    },
    {
      tier: PackageTier.SILVER,
      name: 'Silver Package',
      nameAz: 'Gümüş Paket',
      price: 60,
      durationDays: 30,
      serviceBalance: 0,
      listingBalance: 40,
      discountPercent: 0,
      features: ['Daha çox elan kvotası', 'Vasitəçi kimi elan yerləşdirmə'],
      description: 'Silver package for individual agents',
      descriptionAz: 'Fərdi agentlər üçün gümüş paket',
    },
    {
      tier: PackageTier.GOLD,
      name: 'Gold Package',
      nameAz: 'Qızıl Paket',
      price: 100,
      durationDays: 30,
      serviceBalance: 0,
      listingBalance: 80,
      discountPercent: 0,
      features: ['Geniş elan kvotası', 'Vasitəçi kimi elan yerləşdirmə'],
      description: 'Gold package for individual agents',
      descriptionAz: 'Fərdi agentlər üçün qızıl paket',
    },
    {
      tier: PackageTier.PLATINUM,
      name: 'Platinum Package',
      nameAz: 'Platin Paket',
      price: 150,
      durationDays: 30,
      serviceBalance: 0,
      listingBalance: 150,
      discountPercent: 0,
      features: ['Maksimum elan kvotası', 'Vasitəçi kimi elan yerləşdirmə'],
      description: 'Platinum package for individual agents',
      descriptionAz: 'Fərdi agentlər üçün platin paket',
    },
  ],
};

async function seedPackages() {
  console.log('🚀 Starting package seeding...');

  try {
    // Initialize database connection
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('✅ Database connected');
    }

    const packageRepository = AppDataSource.getRepository(Package);

    let created = 0;
    let updated = 0;
    let skipped = 0;

    // Seed residential complex packages
    for (const pkgDef of PACKAGE_DEFINITIONS.residential_complex) {
      const existing = await packageRepository.findOne({
        where: {
          type: PackageType.RESIDENTIAL_COMPLEX,
          tier: pkgDef.tier,
        },
      });

      if (existing) {
        // Update existing package
        Object.assign(existing, {
          name: pkgDef.name,
          nameAz: pkgDef.nameAz,
          price: pkgDef.price,
          durationDays: pkgDef.durationDays,
          serviceBalance: pkgDef.serviceBalance,
          listingBalance: null,
          discountPercent: pkgDef.discountPercent,
          features: pkgDef.features,
          description: pkgDef.description,
          descriptionAz: pkgDef.descriptionAz,
          isActive: true,
        });
        await packageRepository.save(existing);
        updated++;
        console.log(`✅ Updated ${pkgDef.tier} package for residential complexes`);
      } else {
        // Create new package
        const pkg = packageRepository.create({
          type: PackageType.RESIDENTIAL_COMPLEX,
          tier: pkgDef.tier,
          name: pkgDef.name,
          nameAz: pkgDef.nameAz,
          price: pkgDef.price,
          durationDays: pkgDef.durationDays,
          serviceBalance: pkgDef.serviceBalance,
          listingBalance: null,
          discountPercent: pkgDef.discountPercent,
          features: pkgDef.features,
          description: pkgDef.description,
          descriptionAz: pkgDef.descriptionAz,
          isActive: true,
        });
        await packageRepository.save(pkg);
        created++;
        console.log(`✅ Created ${pkgDef.tier} package for residential complexes`);
      }
    }

    // Seed agency packages
    for (const pkgDef of PACKAGE_DEFINITIONS.agency) {
      const existing = await packageRepository.findOne({
        where: {
          type: PackageType.AGENCY,
          tier: pkgDef.tier,
        },
      });

      if (existing) {
        // Update existing package
        Object.assign(existing, {
          name: pkgDef.name,
          nameAz: pkgDef.nameAz,
          price: pkgDef.price,
          durationDays: pkgDef.durationDays,
          serviceBalance: pkgDef.serviceBalance,
          listingBalance: pkgDef.listingBalance,
          discountPercent: pkgDef.discountPercent,
          features: pkgDef.features,
          description: pkgDef.description,
          descriptionAz: pkgDef.descriptionAz,
          isActive: true,
        });
        await packageRepository.save(existing);
        updated++;
        console.log(`✅ Updated ${pkgDef.tier} package for agencies`);
      } else {
        // Create new package
        const pkg = packageRepository.create({
          type: PackageType.AGENCY,
          tier: pkgDef.tier,
          name: pkgDef.name,
          nameAz: pkgDef.nameAz,
          price: pkgDef.price,
          durationDays: pkgDef.durationDays,
          serviceBalance: pkgDef.serviceBalance,
          listingBalance: pkgDef.listingBalance,
          discountPercent: pkgDef.discountPercent,
          features: pkgDef.features,
          description: pkgDef.description,
          descriptionAz: pkgDef.descriptionAz,
          isActive: true,
        });
        await packageRepository.save(pkg);
        created++;
        console.log(`✅ Created ${pkgDef.tier} package for agencies`);
      }
    }

    // Seed individual agent (Fərdi agent) packages
    for (const pkgDef of PACKAGE_DEFINITIONS.individual_agent) {
      const existing = await packageRepository.findOne({
        where: {
          type: PackageType.INDIVIDUAL_AGENT,
          tier: pkgDef.tier,
        },
      });

      if (existing) {
        Object.assign(existing, {
          name: pkgDef.name,
          nameAz: pkgDef.nameAz,
          price: pkgDef.price,
          durationDays: pkgDef.durationDays,
          serviceBalance: pkgDef.serviceBalance,
          listingBalance: pkgDef.listingBalance,
          discountPercent: pkgDef.discountPercent,
          features: pkgDef.features,
          description: pkgDef.description,
          descriptionAz: pkgDef.descriptionAz,
          isActive: true,
        });
        await packageRepository.save(existing);
        updated++;
        console.log(`✅ Updated ${pkgDef.tier} package for Fərdi agent`);
      } else {
        const pkg = packageRepository.create({
          type: PackageType.INDIVIDUAL_AGENT,
          tier: pkgDef.tier,
          name: pkgDef.name,
          nameAz: pkgDef.nameAz,
          price: pkgDef.price,
          durationDays: pkgDef.durationDays,
          serviceBalance: pkgDef.serviceBalance,
          listingBalance: pkgDef.listingBalance,
          discountPercent: pkgDef.discountPercent,
          features: pkgDef.features,
          description: pkgDef.description,
          descriptionAz: pkgDef.descriptionAz,
          isActive: true,
        });
        await packageRepository.save(pkg);
        created++;
        console.log(`✅ Created ${pkgDef.tier} package for Fərdi agent`);
      }
    }

    console.log('\n📊 Summary:');
    console.log(`   Created: ${created}`);
    console.log(`   Updated: ${updated}`);
    console.log(`   Skipped: ${skipped}`);
    console.log('\n✅ Package seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding packages:', error);
    throw error;
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('✅ Database connection closed');
    }
  }
}

// Run if executed directly
if (require.main === module) {
  seedPackages()
    .then(() => {
      console.log('✅ Script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Script failed:', error);
      process.exit(1);
    });
}

export { seedPackages };
