import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { NotificationGateway } from '../notifications/notification.gateway';
import { exec } from 'child_process';
import { promisify } from 'util';
import { ConfigService } from '@nestjs/config';

const execAsync = promisify(exec);

@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);

  constructor(
    private readonly adminNotificationService: AdminNotificationService,
    private readonly notificationGateway: NotificationGateway,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Cron job - runs daily at 2 AM to backup database
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async performBackup(): Promise<void> {
    this.logger.log('Starting daily database backup...');

    try {
      const dbHost = this.configService.get('DATABASE_HOST') || 'localhost';
      const dbPort = this.configService.get('DATABASE_PORT') || '5433';
      const dbUser = this.configService.get('DATABASE_USER') || 'apartments';
      const dbPassword = this.configService.get('DATABASE_PASSWORD') || 'apartments_dev';
      const dbName = this.configService.get('DATABASE_NAME') || 'apartments_db';

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `backup-${timestamp}.sql`;
      const backupPath = `/tmp/${backupFileName}`;

      // Set PGPASSWORD environment variable for pg_dump
      const env = { ...process.env, PGPASSWORD: dbPassword };

      // Perform backup
      const { stdout, stderr } = await execAsync(
        `pg_dump -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} -F c -f ${backupPath}`,
        { env, maxBuffer: 10 * 1024 * 1024 }, // 10MB buffer
      );

      if (stderr && !stderr.includes('WARNING')) {
        throw new Error(`Backup failed: ${stderr}`);
      }

      // Get backup file size
      const { stdout: sizeOutput } = await execAsync(`stat -f%z ${backupPath}`, { env });
      const sizeBytes = parseInt(sizeOutput.trim());
      const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2);

      this.logger.log(`✅ Database backup completed successfully: ${backupFileName} (${sizeMB} MB)`);

      // Create admin notification for successful backup
      try {
        const notification = await this.adminNotificationService.notifySystemEvent(
          'Verilənlər bazası backup tamamlandı',
          `Günlük backup uğurla tamamlandı. Fayl: ${backupFileName} (${sizeMB} MB)`,
          'info',
          {
            backupFileName,
            backupSize: `${sizeMB} MB`,
            backupPath,
            link: '/system/backups',
          },
        );

        // Broadcast notification via WebSocket
        try {
          await this.notificationGateway.broadcastNotification(notification);
        } catch (wsError: any) {
          this.logger.warn(`⚠️ WebSocket broadcast failed for backup notification:`, wsError.message);
        }
      } catch (error: any) {
        this.logger.error('❌ Error creating backup notification:', error);
      }
    } catch (error: any) {
      this.logger.error('❌ Database backup failed:', error);

      // Create admin notification for backup failure
      try {
        const notification = await this.adminNotificationService.notifySystemEvent(
          'Backup uğursuz oldu',
          `Günlük backup zamanı xəta baş verdi: ${error.message}`,
          'error',
          {
            error: error.message,
            link: '/system/backups',
          },
        );

        // Broadcast notification via WebSocket
        try {
          await this.notificationGateway.broadcastNotification(notification);
        } catch (wsError: any) {
          this.logger.warn(`⚠️ WebSocket broadcast failed for backup error notification:`, wsError.message);
        }
      } catch (notifError: any) {
        this.logger.error('❌ Error creating backup error notification:', notifError);
      }
    }
  }

  /**
   * Manual backup trigger (can be called via API endpoint)
   */
  async performManualBackup(): Promise<{ success: boolean; fileName?: string; size?: string; error?: string }> {
    this.logger.log('Starting manual database backup...');

    try {
      const dbHost = this.configService.get('DATABASE_HOST') || 'localhost';
      const dbPort = this.configService.get('DATABASE_PORT') || '5433';
      const dbUser = this.configService.get('DATABASE_USER') || 'apartments';
      const dbPassword = this.configService.get('DATABASE_PASSWORD') || 'apartments_dev';
      const dbName = this.configService.get('DATABASE_NAME') || 'apartments_db';

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `backup-manual-${timestamp}.sql`;
      const backupPath = `/tmp/${backupFileName}`;

      const env = { ...process.env, PGPASSWORD: dbPassword };

      const { stdout, stderr } = await execAsync(
        `pg_dump -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} -F c -f ${backupPath}`,
        { env, maxBuffer: 10 * 1024 * 1024 },
      );

      if (stderr && !stderr.includes('WARNING')) {
        throw new Error(`Backup failed: ${stderr}`);
      }

      const { stdout: sizeOutput } = await execAsync(`stat -f%z ${backupPath}`, { env });
      const sizeBytes = parseInt(sizeOutput.trim());
      const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2);

      this.logger.log(`✅ Manual backup completed: ${backupFileName} (${sizeMB} MB)`);

      // Create admin notification
      try {
        const notification = await this.adminNotificationService.notifySystemEvent(
          'Manual backup tamamlandı',
          `Manual backup uğurla tamamlandı: ${backupFileName} (${sizeMB} MB)`,
          'info',
          {
            backupFileName,
            backupSize: `${sizeMB} MB`,
            backupPath,
            link: '/system/backups',
          },
        );

        await this.notificationGateway.broadcastNotification(notification);
      } catch (error: any) {
        this.logger.warn(`⚠️ Error creating manual backup notification:`, error.message);
      }

      return {
        success: true,
        fileName: backupFileName,
        size: `${sizeMB} MB`,
      };
    } catch (error: any) {
      this.logger.error('❌ Manual backup failed:', error);

      // Create error notification
      try {
        const notification = await this.adminNotificationService.notifySystemEvent(
          'Manual backup uğursuz oldu',
          `Manual backup zamanı xəta: ${error.message}`,
          'error',
          {
            error: error.message,
            link: '/system/backups',
          },
        );

        await this.notificationGateway.broadcastNotification(notification);
      } catch (notifError: any) {
        this.logger.error('❌ Error creating backup error notification:', notifError);
      }

      return {
        success: false,
        error: error.message,
      };
    }
  }
}

