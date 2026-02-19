# API: Media System

## Overview

Media upload, storage, video transcoding, and content moderation.

**Files:** `media/media.service.ts`, `media/media.controller.ts`, `media/tus-upload.service.ts`, `media/cdn.service.ts`

## Endpoints

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| POST | `/api/media/upload` | Yes | Upload image/file |
| POST | `/api/media/tus/*` | Yes | TUS resumable upload (large files) |
| GET | `/api/media/:id` | No | Get media metadata |
| DELETE | `/api/media/:id` | Yes | Delete media |
| POST | `/api/entity-media/upload` | Yes | Upload for agency/complex profiles |

## Services

| Service | Purpose |
|---------|---------|
| `MediaService` | CRUD, storage, metadata |
| `TusUploadService` | Resumable uploads for large files |
| `CdnService` | CDN URL generation |
| `VideoTranscodingService` | Video format conversion |
| `HlsGeneratorService` | HLS streaming segments |
| `VideoEditingService` | Video manipulation |
| `VideoAnalyticsService` | Video view tracking |
| `StorageLifecycleService` | Cleanup old/orphaned files |
| `UploadRateLimiterService` | Upload rate limiting |

## Content Moderation

| Service | Purpose | Provider |
|---------|---------|----------|
| `ImageValidationService` | Image quality, size, format checks | Local |
| `CloudImageModerationService` | AI image moderation | Sightengine (optional) |
| `FreeModerationService` | Free-tier moderation | Local rules |
| `NsfwDetectionService` | NSFW content detection | Optional external |
| `TextModerationService` | Text content checks | OpenAI (optional) |
| `ProfanityDetectionService` | Profanity filter | Local dictionary |
| `VideoModerationService` | Video content checks | Sightengine (optional) |

## Storage

- MinIO (S3-compatible) for local/production
- Configurable via `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`

## Status: COMPLETE

- Image upload ✅
- TUS resumable upload ✅
- Video transcoding ✅
- CDN URL generation ✅
- Content moderation pipeline ✅
- Rate limiting ✅
- Storage lifecycle cleanup ✅
