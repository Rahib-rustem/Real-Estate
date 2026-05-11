import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  HeadBucketCommand,
  CreateBucketCommand,
  HeadObjectCommand,
  PutBucketCorsCommand,
  PutBucketLifecycleConfigurationCommand,
  ListObjectsV2Command,
  ListMultipartUploadsCommand,
  AbortMultipartUploadCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  type CompletedPart,
  type LifecycleRule,
  type CORSRule,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Readable } from 'stream';

async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

/**
 * Central S3-compatible storage (MinIO / AWS) using AWS SDK v3.
 */
@Injectable()
export class StorageService {
  readonly client: S3Client;
  readonly defaultBucket: string;

  constructor(private readonly config: ConfigService) {
    const minioHost =
      this.config.get<string>('MINIO_HOST') || this.config.get<string>('S3_HOST') || 'localhost';
    const minioPort =
      this.config.get<string>('MINIO_PORT') || this.config.get<string>('S3_PORT') || '9010';
    const endpoint = this.config.get<string>('S3_ENDPOINT') || `http://${minioHost}:${minioPort}`;

    this.client = new S3Client({
      region: this.config.get<string>('AWS_REGION') || 'us-east-1',
      endpoint,
      credentials: {
        accessKeyId: this.config.get<string>('S3_ACCESS_KEY') || 'minioadmin',
        secretAccessKey: this.config.get<string>('S3_SECRET_KEY') || 'minioadmin',
      },
      forcePathStyle: true,
    });

    this.defaultBucket = this.config.get<string>('S3_BUCKET') || 'apartments-media';
  }

  get bucketName(): string {
    return this.defaultBucket;
  }

  async headBucket(bucket: string = this.defaultBucket): Promise<void> {
    await this.client.send(new HeadBucketCommand({ Bucket: bucket }));
  }

  async createBucket(bucket: string = this.defaultBucket): Promise<void> {
    await this.client.send(new CreateBucketCommand({ Bucket: bucket }));
  }

  async putBucketCors(bucket: string, rules: CORSRule[]): Promise<void> {
    await this.client.send(
      new PutBucketCorsCommand({
        Bucket: bucket,
        CORSConfiguration: { CORSRules: rules },
      }),
    );
  }

  async putBucketLifecycleConfiguration(bucket: string, rules: LifecycleRule[]): Promise<void> {
    await this.client.send(
      new PutBucketLifecycleConfigurationCommand({
        Bucket: bucket,
        LifecycleConfiguration: { Rules: rules },
      }),
    );
  }

  async deleteObject(key: string, bucket: string = this.defaultBucket): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }

  async deleteObjects(keys: { Key: string }[], bucket: string = this.defaultBucket): Promise<void> {
    if (keys.length === 0) return;
    await this.client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: keys },
      }),
    );
  }

  async getObjectBuffer(key: string, bucket: string = this.defaultBucket): Promise<Buffer> {
    const out = await this.client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const body = out.Body as Readable;
    return streamToBuffer(body);
  }

  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
    bucket: string = this.defaultBucket,
  ): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async headObject(key: string, bucket: string = this.defaultBucket) {
    return this.client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  }

  async getSignedPutObjectUrl(
    key: string,
    contentType: string,
    expiresIn = 3600,
    bucket: string = this.defaultBucket,
  ): Promise<string> {
    const cmd = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });
    return getSignedUrl(this.client, cmd, { expiresIn });
  }

  async getSignedGetObjectUrl(
    key: string,
    expiresIn = 3600,
    bucket: string = this.defaultBucket,
  ): Promise<string> {
    const cmd = new GetObjectCommand({ Bucket: bucket, Key: key });
    return getSignedUrl(this.client, cmd, { expiresIn });
  }

  async listObjectsV2Page(
    continuationToken: string | undefined,
    bucket: string = this.defaultBucket,
  ) {
    return this.client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: continuationToken,
      }),
    );
  }

  async listMultipartUploads(bucket: string = this.defaultBucket) {
    return this.client.send(new ListMultipartUploadsCommand({ Bucket: bucket }));
  }

  async abortMultipartUpload(
    key: string,
    uploadId: string,
    bucket: string = this.defaultBucket,
  ): Promise<void> {
    await this.client.send(
      new AbortMultipartUploadCommand({
        Bucket: bucket,
        Key: key,
        UploadId: uploadId,
      }),
    );
  }

  async createMultipartUpload(
    key: string,
    contentType: string,
    bucket: string = this.defaultBucket,
  ): Promise<string> {
    const out = await this.client.send(
      new CreateMultipartUploadCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
      }),
    );
    if (!out.UploadId) throw new Error('S3 createMultipartUpload returned no UploadId');
    return out.UploadId;
  }

  async uploadPart(
    key: string,
    uploadId: string,
    partNumber: number,
    body: Buffer,
    bucket: string = this.defaultBucket,
  ): Promise<string> {
    const out = await this.client.send(
      new UploadPartCommand({
        Bucket: bucket,
        Key: key,
        UploadId: uploadId,
        PartNumber: partNumber,
        Body: body,
      }),
    );
    if (!out.ETag) throw new Error('S3 uploadPart returned no ETag');
    return out.ETag;
  }

  async completeMultipartUpload(
    key: string,
    uploadId: string,
    parts: { PartNumber: number; ETag: string }[],
    bucket: string = this.defaultBucket,
  ): Promise<void> {
    const completed: CompletedPart[] = parts
      .sort((a, b) => a.PartNumber - b.PartNumber)
      .map((p) => ({ PartNumber: p.PartNumber, ETag: p.ETag }));
    await this.client.send(
      new CompleteMultipartUploadCommand({
        Bucket: bucket,
        Key: key,
        UploadId: uploadId,
        MultipartUpload: { Parts: completed },
      }),
    );
  }
}
