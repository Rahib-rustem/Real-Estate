import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || process.env.DB_PORT || '5433'),
  username: process.env.DATABASE_USER || process.env.DB_USER || 'apartments',
  password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD || 'apartments_dev',
  database: process.env.DATABASE_NAME || process.env.DB_NAME || 'apartments_db',
  entities: [path.join(__dirname, 'entities/**/*.entity{.ts,.js}')],
  migrations: [path.join(__dirname, 'migrations/**/*{.ts,.js}')],
  synchronize: false, // Always use migrations
  logging: process.env.NODE_ENV === 'development',
});

