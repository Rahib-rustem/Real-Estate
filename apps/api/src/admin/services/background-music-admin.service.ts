import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BackgroundMusicTrack, MusicCategory } from '@apartments/database';
import type {
  BackgroundMusicFindAllOptions,
  BackgroundMusicPaginatedResponse,
  BackgroundMusicUpdatePayload,
  BackgroundMusicUrlInfo,
  BackgroundMusicWhereClause,
} from '../types/background-music.types';
import * as AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import { promisify } from 'util';
import { execFile } from 'child_process';
import * as fs from 'fs/promises';
import * as path from 'path';
import axios from 'axios';

import { URL_ENV_DEFAULTS } from '@apartments/shared';
import { AuditLogService } from '../../audit/audit-log.service';
import { AuditModule } from '@apartments/database';
import { getErrorMessage } from '../../common/types/errors.types';

const execFilePromise = promisify(execFile);

/** Allowed URL hosts for YouTube/audio import (SSRF protection) */
const ALLOWED_IMPORT_HOSTS = [
  'www.youtube.com',
  'youtube.com',
  'youtu.be',
  'm.youtube.com',
  'soundcloud.com',
  'www.soundcloud.com',
  'vimeo.com',
  'www.vimeo.com',
];

function isAllowedImportUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ALLOWED_IMPORT_HOSTS.some(
      (h) => parsed.hostname === h || parsed.hostname.endsWith('.' + h),
    );
  } catch {
    return false;
  }
}

@Injectable()
export class BackgroundMusicAdminService {
  private readonly logger = new Logger(BackgroundMusicAdminService.name);
  private s3: AWS.S3;
  private bucketName: string;

  constructor(
    @InjectRepository(BackgroundMusicTrack)
    private readonly trackRepository: Repository<BackgroundMusicTrack>,
    private readonly auditLogService: AuditLogService,
  ) {
    const minioHost = process.env.MINIO_HOST || process.env.S3_HOST || 'localhost';
    const minioPort = process.env.MINIO_PORT || process.env.S3_PORT || '9010';
    const s3Endpoint = process.env.S3_ENDPOINT || `http://${minioHost}:${minioPort}`;
    this.s3 = new AWS.S3({
      endpoint: s3Endpoint,
      accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
      s3ForcePathStyle: true,
      signatureVersion: 'v4',
    });
    this.bucketName = process.env.S3_BUCKET || 'apartments-media';
  }

  async findAll(
    options?: BackgroundMusicFindAllOptions,
  ): Promise<BackgroundMusicPaginatedResponse> {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: BackgroundMusicWhereClause = {};
    if (options?.category) {
      where.category = options.category;
    }

    const [items, total] = await this.trackRepository.findAndCount({
      where,
      order: { sortOrder: 'ASC', createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<BackgroundMusicTrack> {
    const track = await this.trackRepository.findOne({ where: { id } });
    if (!track) {
      throw new NotFoundException(`Background music track ${id} not found`);
    }
    return track;
  }

  async upload(
    file: Express.Multer.File,
    name: string,
    category: MusicCategory,
    adminId?: string,
  ): Promise<BackgroundMusicTrack> {
    if (!file) {
      throw new BadRequestException('MP3 file is required');
    }

    const fileId = uuidv4();
    const fileKey = `background-music/${fileId}.mp3`;

    // Upload to S3
    await this.s3
      .putObject({
        Bucket: this.bucketName,
        Key: fileKey,
        Body: file.buffer,
        ContentType: 'audio/mpeg',
      })
      .promise();

    const s3PublicUrl =
      process.env.S3_PUBLIC_URL ||
      process.env.S3_ENDPOINT ||
      URL_ENV_DEFAULTS.devMinioPublicOrigin;
    const fileUrl = `${s3PublicUrl}/${this.bucketName}/${fileKey}`;

    // Try to extract duration via ffprobe
    let durationSeconds: number | null = null;
    try {
      const tempPath = path.join('/tmp', `${fileId}.mp3`);
      await fs.writeFile(tempPath, file.buffer);
      const { stdout } = await execFilePromise('ffprobe', [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        tempPath,
      ]);
      const metadata = JSON.parse(stdout);
      durationSeconds = parseFloat(metadata.format?.duration) || null;
      await fs.unlink(tempPath).catch(() => {});
    } catch (err: unknown) {
      this.logger.warn(`Could not extract MP3 duration: ${getErrorMessage(err)}`);
    }

    // Get next sort order
    const maxSort = await this.trackRepository
      .createQueryBuilder('t')
      .select('MAX(t.sortOrder)', 'max')
      .getRawOne();
    const sortOrder = (maxSort?.max || 0) + 1;

    const track = this.trackRepository.create({
      name,
      category,
      fileKey,
      fileUrl,
      durationSeconds,
      fileSizeBytes: file.size,
      isActive: true,
      sortOrder,
    });

    const saved = await this.trackRepository.save(track);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.OTHER,
        action: 'created',
        entityType: 'background_music_track',
        entityId: saved.id,
        entityName: saved.name,
        actionDescription: 'Background music track uploaded',
      });
    }
    return saved;
  }

  async update(
    id: string,
    data: BackgroundMusicUpdatePayload,
    adminId?: string,
  ): Promise<BackgroundMusicTrack> {
    const track = await this.findOne(id);
    if (data.name !== undefined) track.name = data.name;
    if (data.category !== undefined) track.category = data.category;
    const saved = await this.trackRepository.save(track);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.OTHER,
        action: 'updated',
        entityType: 'background_music_track',
        entityId: id,
        entityName: saved.name,
      });
    }
    return saved;
  }

  async toggleActive(id: string, adminId?: string): Promise<BackgroundMusicTrack> {
    const track = await this.findOne(id);
    track.isActive = !track.isActive;
    const saved = await this.trackRepository.save(track);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.OTHER,
        action: 'updated',
        entityType: 'background_music_track',
        entityId: id,
        entityName: track.name,
        actionDescription: `Track ${saved.isActive ? 'activated' : 'deactivated'}`,
      });
    }
    return saved;
  }

  async reorder(ids: string[], adminId?: string): Promise<void> {
    const updates = ids.map((id, index) =>
      this.trackRepository.update(id, { sortOrder: index + 1 }),
    );
    await Promise.all(updates);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.OTHER,
        action: 'updated',
        entityType: 'background_music_track',
        entityId: ids[0] ?? '',
        actionDescription: `Reordered ${ids.length} tracks`,
        metadata: { trackIds: ids },
      });
    }
  }

  async remove(id: string, adminId?: string): Promise<void> {
    const track = await this.findOne(id);

    // Delete from S3 if it's an uploaded file (not external)
    if (!track.fileKey.startsWith('external/')) {
      try {
        await this.s3
          .deleteObject({
            Bucket: this.bucketName,
            Key: track.fileKey,
          })
          .promise();
      } catch (err: unknown) {
        this.logger.warn(`Failed to delete S3 file ${track.fileKey}: ${getErrorMessage(err)}`);
      }
    }

    const name = track.name;
    await this.trackRepository.remove(track);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.OTHER,
        action: 'deleted',
        entityType: 'background_music_track',
        entityId: id,
        entityName: name,
      });
    }
  }

  async getUrlInfo(url: string): Promise<BackgroundMusicUrlInfo> {
    if (!isAllowedImportUrl(url)) {
      throw new BadRequestException('Yalnız YouTube, SoundCloud və Vimeo linkləri qəbul olunur.');
    }
    try {
      const { stdout } = await execFilePromise(
        'yt-dlp',
        ['--no-playlist', '--print', 'title', '--print', 'duration', url],
        { timeout: 30000 },
      );
      const lines = stdout.trim().split('\n');
      const title = lines[0]?.trim() || 'Unknown';
      const duration = parseFloat(lines[1]?.trim()) || 0;
      return { title, duration };
    } catch (err: unknown) {
      this.logger.error(`yt-dlp info failed for ${url}: ${getErrorMessage(err)}`);
      throw new BadRequestException(
        'URL məlumatlarını almaq mümkün olmadı. URL-in düzgün olduğundan əmin olun.',
      );
    }
  }

  async importFromUrl(
    url: string,
    name: string,
    category: MusicCategory,
    adminId?: string,
  ): Promise<BackgroundMusicTrack> {
    if (!isAllowedImportUrl(url)) {
      throw new BadRequestException('Yalnız YouTube, SoundCloud və Vimeo linkləri qəbul olunur.');
    }
    const fileId = uuidv4();
    const tempPath = path.join('/tmp', `${fileId}.%(ext)s`);
    const mp3Path = path.join('/tmp', `${fileId}.mp3`);

    try {
      // Download audio as MP3 via yt-dlp (execFile = no shell, no injection)
      this.logger.log(`Downloading audio from URL: ${url}`);
      await execFilePromise(
        'yt-dlp',
        [
          '--no-playlist',
          '-x',
          '--audio-format',
          'mp3',
          '--audio-quality',
          '128K',
          '-o',
          tempPath,
          url,
        ],
        { timeout: 120000 },
      );

      const fileBuffer = await fs.readFile(mp3Path);
      const fileStat = await fs.stat(mp3Path);

      // Get duration via ffprobe
      let durationSeconds: number | null = null;
      try {
        const { stdout } = await execFilePromise('ffprobe', [
          '-v',
          'quiet',
          '-print_format',
          'json',
          '-show_format',
          mp3Path,
        ]);
        const metadata = JSON.parse(stdout);
        durationSeconds = parseFloat(metadata.format?.duration) || null;
      } catch (err: unknown) {
        this.logger.warn(`Could not extract duration: ${getErrorMessage(err)}`);
      }

      // Upload to S3
      const fileKey = `background-music/${fileId}.mp3`;
      await this.s3
        .putObject({
          Bucket: this.bucketName,
          Key: fileKey,
          Body: fileBuffer,
          ContentType: 'audio/mpeg',
        })
        .promise();

      const s3PublicUrl =
        process.env.S3_PUBLIC_URL ||
        process.env.S3_ENDPOINT ||
        URL_ENV_DEFAULTS.devMinioPublicOrigin;
      const fileUrl = `${s3PublicUrl}/${this.bucketName}/${fileKey}`;

      // Get next sort order
      const maxSort = await this.trackRepository
        .createQueryBuilder('t')
        .select('MAX(t.sortOrder)', 'max')
        .getRawOne();
      const sortOrder = (maxSort?.max || 0) + 1;

      const track = this.trackRepository.create({
        name,
        category,
        fileKey,
        fileUrl,
        durationSeconds,
        fileSizeBytes: fileStat.size,
        isActive: true,
        sortOrder,
      });

      const saved = await this.trackRepository.save(track);
      if (adminId) {
        await this.auditLogService.logAdminAction({
          adminId,
          module: AuditModule.OTHER,
          action: 'created',
          entityType: 'background_music_track',
          entityId: saved.id,
          entityName: saved.name,
          actionDescription: 'Background music track imported from URL',
          metadata: { sourceUrl: url },
        });
      }
      return saved;
    } catch (err: unknown) {
      if (err instanceof BadRequestException) throw err;
      this.logger.error(`Import from URL failed: ${getErrorMessage(err)}`);
      throw new BadRequestException('URL-dən import zamanı xəta baş verdi. Yenidən cəhd edin.');
    } finally {
      // Clean up temp file
      await fs.unlink(mp3Path).catch(() => {});
    }
  }

  async getAudioBuffer(track: BackgroundMusicTrack): Promise<Buffer> {
    if (track.fileKey.startsWith('external/')) {
      // Proxy external URL (archive.org etc) — retry once on failure
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await axios.get(track.fileUrl, {
            responseType: 'arraybuffer',
            timeout: 30000,
            headers: { 'User-Agent': 'Mozilla/5.0' },
          });
          return Buffer.from(response.data);
        } catch (err: unknown) {
          this.logger.warn(
            `External music fetch attempt ${attempt + 1} failed for ${track.fileUrl}: ${getErrorMessage(err)}`,
          );
          if (attempt === 1) throw err;
        }
      }
    }

    // Fetch from S3
    const obj = await this.s3.getObject({ Bucket: this.bucketName, Key: track.fileKey }).promise();
    return obj.Body as Buffer;
  }
}
