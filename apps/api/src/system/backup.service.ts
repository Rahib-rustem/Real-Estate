import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { NotificationGateway } from '../notifications/notification.gateway';
import { exec } from 'child_process';
import { promisify } from 'util';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

import { getErrorMessage } from '../common/types/errors.types';
const execAsync = promisify(exec);

@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);
  private readonly backupDir: string;
  private readonly maxBackups: number;

  constructor(
    private readonly adminNotificationService: AdminNotificationService,
    private readonly notificationGateway: NotificationGateway,
    private readonly configService: ConfigService,
  ) {
    // Use persistent backup directory (mounted volume in Docker)
    this.backupDir = this.configService.get('BACKUP_DIR') || '/var/backups/apartments';
    this.maxBackups = parseInt(this.configService.get('BACKUP_MAX_COUNT') || '14', 10);

    // Ensure backup directory exists
    try {
      if (!fs.existsSync(this.backupDir)) {
        fs.mkdirSync(this.backupDir, { recursive: true });
      }
    } catch (err: unknown) {
      this.logger.warn(
        `Could not create backup directory ${this.backupDir}: ${getErrorMessage(err)}`,
      );
    }
  }

  /**
   * Get file size in bytes (cross-platform: works on Linux and macOS)
   */
  private getFileSize(filePath: string): number {
    try {
      const stats = fs.statSync(filePath);
      return stats.size;
    } catch {
      return 0;
    }
  }

  /**
   * Remove old backups, keeping only the most recent `maxBackups`
   */
  private async cleanOldBackups(): Promise<void> {
    try {
      const files = fs
        .readdirSync(this.backupDir)
        .filter((f) => f.startsWith('backup-') && f.endsWith('.sql'))
        .map((f) => ({
          name: f,
          path: path.join(this.backupDir, f),
          mtime: fs.statSync(path.join(this.backupDir, f)).mtime.getTime(),
        }))
        .sort((a, b) => b.mtime - a.mtime); // newest first

      if (files.length > this.maxBackups) {
        const toDelete = files.slice(this.maxBackups);
        for (const file of toDelete) {
          fs.unlinkSync(file.path);
          this.logger.log(`Deleted old backup: ${file.name}`);
        }
      }
    } catch (err: unknown) {
      this.logger.warn(`Error cleaning old backups: ${getErrorMessage(err)}`);
    }
  }

  /**
   * Upload backup to S3/MinIO if configured
   */
  private async uploadToS3(backupPath: string, fileName: string): Promise<boolean> {
    const s3Endpoint = this.configService.get('S3_ENDPOINT');
    const s3Bucket =
      this.configService.get('S3_BACKUP_BUCKET') || this.configService.get('S3_BUCKET');
    const s3AccessKey = this.configService.get('S3_ACCESS_KEY');
    const s3SecretKey = this.configService.get('S3_SECRET_KEY');

    if (!s3Endpoint || !s3Bucket || !s3AccessKey || !s3SecretKey) {
      this.logger.debug('S3 not configured for backups, skipping upload');
      return false;
    }

    try {
      // Use mc (MinIO client) if available, otherwise skip
      const s3Path = `backups/${fileName}`;
      const env = {
        ...process.env,
        MC_HOST_backup: `${s3Endpoint.replace(/\/$/, '')}`,
        AWS_ACCESS_KEY_ID: s3AccessKey,
        AWS_SECRET_ACCESS_KEY: s3SecretKey,
      };

      // Try using aws cli (more commonly available in Docker images)
      await execAsync(
        `aws s3 cp "${backupPath}" "s3://${s3Bucket}/${s3Path}" --endpoint-url "${s3Endpoint}"`,
        { env },
      );

      this.logger.log(`Backup uploaded to S3: ${s3Bucket}/${s3Path}`);
      return true;
    } catch (err: unknown) {
      this.logger.warn(`S3 upload failed (backup still saved locally): ${getErrorMessage(err)}`);
      return false;
    }
  }

  /**
   * Cron job - runs daily at 2 AM to backup database
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async performBackup(): Promise<void> {
    this.logger.log('Starting daily database backup...');

    try {
      const dbHost =
        this.configService.get('DATABASE_HOST') || this.configService.get('DB_HOST') || 'localhost';
      const dbPort =
        this.configService.get('DATABASE_PORT') || this.configService.get('DB_PORT') || '5432';
      const dbUser =
        this.configService.get('DATABASE_USER') ||
        this.configService.get('DB_USERNAME') ||
        'apartments';
      const dbPassword =
        this.configService.get('DATABASE_PASSWORD') ||
        this.configService.get('DB_PASSWORD') ||
        'apartments_dev';
      const dbName =
        this.configService.get('DATABASE_NAME') ||
        this.configService.get('DB_DATABASE') ||
        'apartments_db';

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `backup-${timestamp}.sql`;
      const backupPath = path.join(this.backupDir, backupFileName);

      // Set PGPASSWORD environment variable for pg_dump
      const env = { ...process.env, PGPASSWORD: dbPassword };

      // Perform backup
      const { stderr } = await execAsync(
        `pg_dump -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} -F c -f "${backupPath}"`,
        { env, maxBuffer: 10 * 1024 * 1024 }, // 10MB buffer
      );

      if (stderr && !stderr.includes('WARNING')) {
        throw new Error(`Backup failed: ${stderr}`);
      }

      // Get backup file size (cross-platform)
      const sizeBytes = this.getFileSize(backupPath);
      const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2);

      this.logger.log(`Database backup completed: ${backupFileName} (${sizeMB} MB)`);

      // Upload to S3 if configured
      const uploaded = await this.uploadToS3(backupPath, backupFileName);

      // Clean old backups (retention policy)
      await this.cleanOldBackups();

      // Create admin notification for successful backup
      try {
        const notification = await this.adminNotificationService.notifySystemEvent(
          'Verilənlər bazası backup tamamlandı',
          `Günlük backup uğurla tamamlandı. Fayl: ${backupFileName} (${sizeMB} MB)${uploaded ? ' - S3-ə yükləndi' : ''}`,
          'info',
          {
            backupFileName,
            backupSize: `${sizeMB} MB`,
            backupPath,
            uploadedToS3: uploaded,
            source: 'backup',
            link: '/system/backup',
          },
        );

        // Broadcast notification via WebSocket
        try {
          await this.notificationGateway.broadcastNotification(notification);
        } catch (wsError: unknown) {
          this.logger.warn(
            `WebSocket broadcast failed for backup notification:`,
            getErrorMessage(wsError),
          );
        }
      } catch (error: unknown) {
        this.logger.error('Error creating backup notification:', error);
      }
    } catch (error: unknown) {
      this.logger.error('Database backup failed:', error);

      // Create admin notification for backup failure
      try {
        const notification = await this.adminNotificationService.notifySystemEvent(
          'Backup uğursuz oldu',
          `Günlük backup zamanı xəta baş verdi: ${getErrorMessage(error)}`,
          'error',
          {
            error: getErrorMessage(error),
            source: 'backup',
            link: '/system/backup',
          },
        );

        // Broadcast notification via WebSocket
        try {
          await this.notificationGateway.broadcastNotification(notification);
        } catch (wsError: unknown) {
          this.logger.warn(
            `WebSocket broadcast failed for backup error notification:`,
            getErrorMessage(wsError),
          );
        }
      } catch (notifError: unknown) {
        this.logger.error('Error creating backup error notification:', notifError);
      }
    }
  }

  /**
   * Manual backup trigger (can be called via API endpoint)
   */
  async performManualBackup(): Promise<{
    success: boolean;
    fileName?: string;
    size?: string;
    uploadedToS3?: boolean;
    error?: string;
  }> {
    this.logger.log('Starting manual database backup...');

    try {
      const dbHost =
        this.configService.get('DATABASE_HOST') || this.configService.get('DB_HOST') || 'localhost';
      const dbPort =
        this.configService.get('DATABASE_PORT') || this.configService.get('DB_PORT') || '5432';
      const dbUser =
        this.configService.get('DATABASE_USER') ||
        this.configService.get('DB_USERNAME') ||
        'apartments';
      const dbPassword =
        this.configService.get('DATABASE_PASSWORD') ||
        this.configService.get('DB_PASSWORD') ||
        'apartments_dev';
      const dbName =
        this.configService.get('DATABASE_NAME') ||
        this.configService.get('DB_DATABASE') ||
        'apartments_db';

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `backup-manual-${timestamp}.sql`;
      const backupPath = path.join(this.backupDir, backupFileName);

      const env = { ...process.env, PGPASSWORD: dbPassword };

      const { stderr } = await execAsync(
        `pg_dump -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} -F c -f "${backupPath}"`,
        { env, maxBuffer: 10 * 1024 * 1024 },
      );

      if (stderr && !stderr.includes('WARNING')) {
        throw new Error(`Backup failed: ${stderr}`);
      }

      // Get backup file size (cross-platform)
      const sizeBytes = this.getFileSize(backupPath);
      const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(2);

      this.logger.log(`Manual backup completed: ${backupFileName} (${sizeMB} MB)`);

      // Upload to S3 if configured
      const uploaded = await this.uploadToS3(backupPath, backupFileName);

      // Clean old backups
      await this.cleanOldBackups();

      // Create admin notification
      try {
        const notification = await this.adminNotificationService.notifySystemEvent(
          'Manual backup tamamlandı',
          `Manual backup uğurla tamamlandı: ${backupFileName} (${sizeMB} MB)${uploaded ? ' - S3-ə yükləndi' : ''}`,
          'info',
          {
            backupFileName,
            backupSize: `${sizeMB} MB`,
            backupPath,
            uploadedToS3: uploaded,
            source: 'backup',
            link: '/system/backup',
          },
        );

        await this.notificationGateway.broadcastNotification(notification);
      } catch (error: unknown) {
        this.logger.warn(`Error creating manual backup notification:`, getErrorMessage(error));
      }

      return {
        success: true,
        fileName: backupFileName,
        size: `${sizeMB} MB`,
        uploadedToS3: uploaded,
      };
    } catch (error: unknown) {
      this.logger.error('Manual backup failed:', error);

      // Create error notification
      try {
        const notification = await this.adminNotificationService.notifySystemEvent(
          'Manual backup uğursuz oldu',
          `Manual backup zamanı xəta: ${getErrorMessage(error)}`,
          'error',
          {
            error: getErrorMessage(error),
            source: 'backup',
            link: '/system/backup',
          },
        );

        await this.notificationGateway.broadcastNotification(notification);
      } catch (notifError: unknown) {
        this.logger.error('Error creating backup error notification:', notifError);
      }

      return {
        success: false,
        error: getErrorMessage(error),
      };
    }
  }
}
