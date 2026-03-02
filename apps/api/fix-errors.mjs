#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const SRC = 'src';

function getImportPath(filePath) {
  const fileDir = path.dirname(filePath);
  const commonTypes = path.join(SRC, 'common', 'types');
  const rel = path.relative(fileDir, commonTypes).replace(/\\/g, '/');
  return rel + '/errors.types';
}

const files = [
  'media/video-editing.service.ts',
  'media/video-analytics.service.ts',
  'media/entity-media.controller.ts',
  'media/entity-media.service.ts',
  'media/cdn.service.ts',
  'media/video-status.service.ts',
  'media/hls-generator.service.ts',
  'media/video-transcoding.service.ts',
  'media/upload-rate-limiter.service.ts',
  'media/storage-lifecycle.service.ts',
  'system/backup.service.ts',
  'admin/services/transactions-admin.service.ts',
  'admin/services/background-music-admin.service.ts',
  'admin/services/payments-admin.service.ts',
  'packages/user-package.service.ts',
  'main.ts',
  'notifications/admin-notification.service.ts',
  'notifications/customer-notification.service.ts',
  'notifications/notification.gateway.ts',
  'agencies/agencies.service.ts',
  'listings/services/listing-expiration.service.ts',
  'listings/services/promotion.service.ts',
  'listings/services/payment.service.ts',
  'listings/webhooks.controller.ts',
  'listings/services/payment-webhook-processor.service.ts',
  'listings/services/duplicate-detection.service.ts',
  'listings/services/enhanced-video-moderation.service.ts',
  'listings/services/user-tier.service.ts',
  'listings/services/profanity-detection.service.ts',
  'listings/services/image-validation.service.ts',
  'auth/auth.service.ts',
  'auth/otp.service.ts',
  'audit/audit-log.service.ts',
  'health/health.controller.ts',
  'common/search/search.module.ts',
  'common/search/search.service.ts',
  'common/search/listing-sync.service.ts',
  'admin/guards/permission.guard.ts',
  'admin/guards/admin.guard.ts',
  'admin/controllers/notifications-admin.controller.ts',
];

for (const f of files) {
  const fullPath = path.join(SRC, f);
  if (!fs.existsSync(fullPath)) continue;
  let c = fs.readFileSync(fullPath, 'utf8');
  const importPath = getImportPath(fullPath);
  const importLine = "import { getErrorMessage } from '" + importPath + "';";

  if (!c.includes('getErrorMessage')) {
    const lastImport = c.match(/import .+ from ['"].+['"];?\s*\n/g);
    if (lastImport) {
      const last = lastImport[lastImport.length - 1];
      const idx = c.lastIndexOf(last) + last.length;
      c = c.slice(0, idx) + '\n' + importLine + '\n' + c.slice(idx);
    } else {
      c = importLine + '\n\n' + c;
    }
  }

  c = c.replace(/catch\s*\(\s*(\w+)\s*:\s*any\s*\)/g, 'catch ($1: unknown)');
  ['err', 'error', 'e', 'wsError', 'notifError', 'editError', 'transcodeError', 'queryError', 'serviceError', 'emitError', 'fallbackError', 'importError', 'requireError', 'directRequireError'].forEach(function(v) {
    c = c.replace(new RegExp('\\b' + v + '\\.message\\b', 'g'), 'getErrorMessage(' + v + ')');
    c = c.replace(new RegExp('\\b' + v + '\\?\\.message\\b', 'g'), 'getErrorMessage(' + v + ')');
  });
  c = c.replace(/(\w+)\?\\.message\s*\|\|\s*['"][^'"]*['"]/g, function(m, v) { return 'getErrorMessage(' + v + ')'; });
  c = c.replace(/(\w+)\.message\s*\|\|\s*['"][^'"]*['"]/g, function(m, v) { return 'getErrorMessage(' + v + ')'; });

  fs.writeFileSync(fullPath, c);
  console.log('Updated:', fullPath);
}
