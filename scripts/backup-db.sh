#!/usr/bin/env bash
# =============================================================================
# PostgreSQL Backup Script for apartments.az
# Usage: ./scripts/backup-db.sh [--docker | --direct]
# =============================================================================
set -euo pipefail

# Configuration (override via env vars)
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USERNAME="${DB_USERNAME:-apartments}"
DB_PASSWORD="${DB_PASSWORD:-apartments_dev}"
DB_DATABASE="${DB_DATABASE:-apartments_db}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
DOCKER_CONTAINER="${DOCKER_CONTAINER:-apartments-postgres}"

# Determine mode
MODE="${1:---direct}"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/${DB_DATABASE}_${TIMESTAMP}.dump"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

# Create backup directory
mkdir -p "$BACKUP_DIR"

log "Starting backup of database '${DB_DATABASE}' (mode: ${MODE})"

if [ "$MODE" = "--docker" ]; then
  # Check if container is running
  if ! docker ps --format '{{.Names}}' | grep -q "^${DOCKER_CONTAINER}$"; then
    log "ERROR: Container '${DOCKER_CONTAINER}' is not running"
    exit 1
  fi

  docker exec "$DOCKER_CONTAINER" \
    pg_dump -U "$DB_USERNAME" -d "$DB_DATABASE" -Fc --no-owner --no-acl \
    > "$BACKUP_FILE"
else
  export PGPASSWORD="$DB_PASSWORD"
  pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_DATABASE" \
    -Fc --no-owner --no-acl \
    > "$BACKUP_FILE"
  unset PGPASSWORD
fi

# Verify backup file
if [ ! -s "$BACKUP_FILE" ]; then
  log "ERROR: Backup file is empty or not created"
  rm -f "$BACKUP_FILE"
  exit 1
fi

BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
log "Backup completed: ${BACKUP_FILE} (${BACKUP_SIZE})"

# Cleanup old backups
if [ "$RETENTION_DAYS" -gt 0 ]; then
  DELETED=$(find "$BACKUP_DIR" -name "${DB_DATABASE}_*.dump" -mtime +"$RETENTION_DAYS" -print -delete | wc -l | tr -d ' ')
  if [ "$DELETED" -gt 0 ]; then
    log "Cleaned up ${DELETED} backup(s) older than ${RETENTION_DAYS} days"
  fi
fi

log "Backup complete"
exit 0
