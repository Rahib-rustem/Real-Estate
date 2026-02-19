/**
 * PM2 Ecosystem Configuration
 * For non-Docker, bare-metal / VM deployments.
 *
 * Usage:
 *   pm2 start ecosystem.config.js --env production
 *   pm2 save
 *   pm2 startup
 *
 * Log rotation (install once):
 *   pm2 install pm2-logrotate
 *   pm2 set pm2-logrotate:max_size 50M
 *   pm2 set pm2-logrotate:retain 30
 *   pm2 set pm2-logrotate:compress true
 */

'use strict';

const path = require('path');
const ROOT = __dirname;

module.exports = {
  apps: [
    // =========================================================================
    // 1. NestJS API  — cluster mode for multi-core utilisation
    // =========================================================================
    {
      name: 'apartments-api',
      script: path.join(ROOT, 'apps/api/dist/main.js'),
      cwd: ROOT,

      // Cluster mode: 2 worker processes (adjust to server vCPU count)
      instances: process.env.API_INSTANCES || 2,
      exec_mode: 'cluster',

      // Auto-restart configuration
      watch: false,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 4000,

      // Memory limit: restart worker if it exceeds 1 GB
      max_memory_restart: '1G',

      // Graceful shutdown: allow 30 s for in-flight requests to drain
      kill_timeout: 30000,
      listen_timeout: 8000,
      wait_ready: true, // Worker sends process.send('ready') after startup
      shutdown_with_message: true,

      // Logging
      error_file: path.join(ROOT, 'logs/api-error.log'),
      out_file: path.join(ROOT, 'logs/api-out.log'),
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,

      // Environment — base (development)
      env: {
        NODE_ENV: 'development',
        PORT: 9002,
        API_HOST: '0.0.0.0',
      },

      // Environment — production (activate with --env production)
      env_production: {
        NODE_ENV: 'production',
        PORT: 9002,
        API_HOST: '127.0.0.1', // Only accessible via nginx reverse proxy

        // Database
        DATABASE_HOST: process.env.DATABASE_HOST || 'localhost',
        DATABASE_PORT: process.env.DATABASE_PORT || 5432,
        DATABASE_USER: process.env.DATABASE_USER || 'apartments',
        DATABASE_PASSWORD: process.env.DATABASE_PASSWORD,
        DATABASE_NAME: process.env.DATABASE_NAME || 'apartments_db',

        // Redis
        REDIS_HOST: process.env.REDIS_HOST || 'localhost',
        REDIS_PORT: process.env.REDIS_PORT || 6379,
        REDIS_PASSWORD: process.env.REDIS_PASSWORD || '',
        REDIS_DB: process.env.REDIS_DB || 0,

        // Elasticsearch
        ELASTICSEARCH_ENABLED: 'true',
        ELASTICSEARCH_NODE: process.env.ELASTICSEARCH_NODE || 'http://localhost:9200',

        // S3 / MinIO
        S3_ENDPOINT: process.env.S3_ENDPOINT,
        S3_ACCESS_KEY: process.env.S3_ACCESS_KEY,
        S3_SECRET_KEY: process.env.S3_SECRET_KEY,
        S3_BUCKET: process.env.S3_BUCKET || 'apartments-media',
        S3_PUBLIC_URL: process.env.S3_PUBLIC_URL,

        // Auth & Security
        JWT_SECRET: process.env.JWT_SECRET,
        JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',

        // CORS
        CORS_ORIGIN: process.env.CORS_ORIGIN || 'https://apartments.az,https://admin.apartments.az',

        // Providers
        EMAIL_PROVIDER: process.env.EMAIL_PROVIDER || 'sendgrid',
        SMS_PROVIDER: process.env.SMS_PROVIDER || 'twilio',
        PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER || 'stripe',

        // Third-party
        SENDGRID_API_KEY: process.env.SENDGRID_API_KEY,
        TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
        TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
        STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
        STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
        OPENAI_API_KEY: process.env.OPENAI_API_KEY,
        SENTRY_DSN: process.env.SENTRY_DSN,

        // URLs (referenced internally)
        API_URL: 'https://api.apartments.az',
        ADMIN_URL_PROD: 'https://admin.apartments.az',
        PUBLIC_URL_PROD: 'https://apartments.az',

        LOG_LEVEL: 'warn',
      },
    },

    // =========================================================================
    // 2. Next.js Public Frontend — fork mode (Next.js manages its own cluster)
    // =========================================================================
    {
      name: 'apartments-public',
      // Next.js standalone server entrypoint
      script: path.join(ROOT, 'apps/public/.next/standalone/apps/public/server.js'),
      cwd: ROOT,

      instances: 1,
      exec_mode: 'fork',

      watch: false,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 4000,
      max_memory_restart: '1G',

      kill_timeout: 15000,
      listen_timeout: 15000,

      error_file: path.join(ROOT, 'logs/public-error.log'),
      out_file: path.join(ROOT, 'logs/public-out.log'),
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',

      env: {
        NODE_ENV: 'development',
        PORT: 9005,
        HOSTNAME: '0.0.0.0',
      },

      env_production: {
        NODE_ENV: 'production',
        PORT: 9005,
        HOSTNAME: '127.0.0.1',

        // API URL used by Next.js server-side rendering
        NEXT_PUBLIC_API_URL: 'https://api.apartments.az',
        API_URL: 'http://127.0.0.1:9002', // Internal loopback for SSR

        NEXT_TELEMETRY_DISABLED: '1',
        SENTRY_DSN: process.env.SENTRY_DSN,
      },
    },

    // =========================================================================
    // 3. Admin SPA — serve static Vite dist via a tiny static file server
    //    In production, prefer nginx serving static files directly.
    //    This entry is for environments without nginx.
    // =========================================================================
    {
      name: 'apartments-admin',
      script: 'npx',
      args: `serve -s ${path.join(ROOT, 'apps/admin/dist')} -l 9001`,
      cwd: ROOT,

      instances: 1,
      exec_mode: 'fork',

      watch: false,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '5s',
      restart_delay: 2000,
      max_memory_restart: '256M',

      kill_timeout: 5000,

      error_file: path.join(ROOT, 'logs/admin-error.log'),
      out_file: path.join(ROOT, 'logs/admin-out.log'),
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',

      env: {
        NODE_ENV: 'development',
      },

      env_production: {
        NODE_ENV: 'production',
      },
    },
  ],
};
