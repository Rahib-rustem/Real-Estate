import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || process.env.DB_PORT || '5432'),
  username: process.env.DATABASE_USER || process.env.DB_USER || 'apartments',
  password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD || 'apartments_dev',
  database: process.env.DATABASE_NAME || process.env.DB_NAME || 'apartments_db',
  entities: [path.join(__dirname, 'entities/**/*.entity{.ts,.js}')],
  migrations: [path.join(__dirname, 'migrations/**/*{.ts,.js}')],
  migrationsTransactionMode: 'each', // Each migration in own tx (needed for enum ADD VALUE + use)
  synchronize: false, // Always use migrations
  logging: process.env.NODE_ENV === 'development',
  // Connection pool configuration to prevent exhaustion
  extra: {
    max: 20, // Maximum number of connections in the pool
    min: 2,  // Minimum number of connections in the pool
    idleTimeoutMillis: 30000, // Close idle connections after 30 seconds
    connectionTimeoutMillis: 10000, // Return an error if a connection cannot be obtained within 10 seconds
  },
});

