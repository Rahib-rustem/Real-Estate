import * as dotenv from 'dotenv';
import * as path from 'path';
import { DataSource } from 'typeorm';
import { AdminUser } from '@apartments/database';
import * as bcrypt from 'bcrypt';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || process.env.DB_PORT || '5433'),
  username: process.env.DATABASE_USER || process.env.DB_USER || 'apartments',
  password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD || 'apartments_dev',
  database: process.env.DATABASE_NAME || process.env.DB_NAME || 'apartments_db',
  entities: [path.join(__dirname, '../../packages/database/src/entities/**/*.entity{.ts,.js}')],
  synchronize: false,
  logging: true,
});

async function createAdmin() {
  try {
    await AppDataSource.initialize();
    console.log('✅ Database connected');

    const mobileNumber = process.argv[2] || '+994708346669';
    const password = process.argv[3] || 'Rahib123';
    const normalizedMobile = mobileNumber.replace(/\D/g, '');

    console.log(`Creating admin user with mobile: ${normalizedMobile}`);

    // Check if admin user exists
    const adminUserRepo = AppDataSource.getRepository(AdminUser);
    let adminUser = await adminUserRepo.findOne({
      where: { mobileNumber: normalizedMobile },
    });

    if (adminUser) {
      console.log('⚠️  Admin user already exists, updating password...');
      const passwordHash = await bcrypt.hash(password, 10);
      adminUser.passwordHash = passwordHash;
      adminUser.isActive = true;
      await adminUserRepo.save(adminUser);
      console.log('✅ Password updated');
    } else {
      console.log('Creating new admin user...');
      const passwordHash = await bcrypt.hash(password, 10);
      adminUser = adminUserRepo.create({
        mobileNumber: normalizedMobile,
        passwordHash,
        isActive: true,
      });
      adminUser = await adminUserRepo.save(adminUser);
      console.log('✅ Admin user created');
    }

    // Check if admin role exists
    const adminRepo = AppDataSource.getRepository('Admin' as any);
    const roleRepo = AppDataSource.getRepository('Role' as any);

    let role = await roleRepo.findOne({ where: { name: 'super_admin' } });
    if (!role) {
      console.log('Creating super_admin role...');
      role = roleRepo.create({
        name: 'super_admin',
        description: 'Super Administrator with all permissions',
      });
      role = await roleRepo.save(role);
      console.log('✅ Super admin role created');
    }

    // Check if admin entry exists
    let admin = await adminRepo.findOne({
      where: { adminUserId: adminUser.id },
    });

    if (!admin) {
      console.log('Creating admin role assignment...');
      admin = adminRepo.create({
        adminUserId: adminUser.id,
        roleId: role.id,
      });
      await adminRepo.save(admin);
      console.log('✅ Admin role assigned');
    } else {
      console.log('✅ Admin role already assigned');
    }

    console.log('\n✅ Admin user setup complete!');
    console.log(`Mobile: ${normalizedMobile}`);
    console.log(`Password: ${password}`);
    console.log('\nYou can now login with these credentials.');

    await AppDataSource.destroy();
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

createAdmin();

