import { NestFactory } from '@nestjs/core';

/**
 * Background worker: Bull processors + shared modules, no HTTP listener and no @nestjs/schedule.
 *
 * Run API as usual (`main.ts`). For dedicated job processing:
 *   WORKER_ONLY=1 node dist/worker.main.js
 *
 * Or: `npm run worker` from apps/api after build.
 */
async function bootstrap() {
  process.env.WORKER_ONLY = '1';
  const { AppModule } = await import('./app.module');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());

  console.log('Worker application context started (Bull consumers; HTTP and cron disabled)');
}

void bootstrap();
