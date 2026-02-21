#!/usr/bin/env bash
# =============================================================================
# PostgreSQL Restore Script for apartments.az
# Usage: ./scripts/restore-db.sh <backup-file> [--docker | --direct]
# =============================================================================
set -euo pipefail

# Configuration (override via env vars)
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USERNAME="${DB_USERNAME:-apartments}"
DB_PASSWORD="${DB_PASSWORD:-apartments_dev}"
DB_DATABASE="${DB_DATABASE:-apartments_db}"
DOCKER_CONTAINER="${DOCKER_CONTAINER:-apartments-postgres}"

BACKUP_FILE="${1:-}"
MODE="${2:---direct}"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup-file> [--docker | --direct]"
  echo ""
  echo "Available backups:"
  ls -lh ./backups/*.dump 2>/dev/null || echo "  No backups found in ./backups/"
  exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
  log "ERROR: Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
log "Restore target: ${DB_DATABASE}"
log "Backup file: ${BACKUP_FILE} (${BACKUP_SIZE})"

# Confirmation prompt
echo ""
echo "WARNING: This will overwrite the '${DB_DATABASE}' database."
read -p "Are you sure? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
  log "Restore cancelled"
  exit 0
fi

log "Starting restore..."

if [ "$MODE" = "--docker" ]; then
  if ! docker ps --format '{{.Names}}' | grep -q "^${DOCKER_CONTAINER}$"; then
    log "ERROR: Container '${DOCKER_CONTAINER}' is not running"
    exit 1
  fi

  docker exec -i "$DOCKER_CONTAINER" \
    pg_restore -U "$DB_USERNAME" -d "$DB_DATABASE" --clean --if-exists --no-owner --no-acl \
    < "$BACKUP_FILE"
else
  export PGPASSWORD="$DB_PASSWORD"
  pg_restore -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_DATABASE" \
    --clean --if-exists --no-owner --no-acl \
    "$BACKUP_FILE"
  unset PGPASSWORD
fi

log "Restore completed successfully"
exit 0
