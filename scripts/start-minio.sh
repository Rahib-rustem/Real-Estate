#!/bin/bash

# Script to start MinIO and ensure it's running
# This is useful after laptop restart when Docker containers don't auto-start

set -e

echo "🚀 Starting MinIO service..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop first."
    exit 1
fi

# Check if MinIO container exists
if docker ps -a | grep -q apartments-minio; then
    echo "📦 MinIO container found"
    
    # Check if it's already running
    if docker ps | grep -q apartments-minio; then
        echo "✅ MinIO is already running"
    else
        echo "🔄 Starting MinIO container..."
        docker start apartments-minio
        
        # Wait for MinIO to be healthy
        echo "⏳ Waiting for MinIO to be ready..."
        max_attempts=30
        attempt=0
        
        while [ $attempt -lt $max_attempts ]; do
            if curl -f http://localhost:9010/minio/health/live > /dev/null 2>&1; then
                echo "✅ MinIO is ready!"
                break
            fi
            attempt=$((attempt + 1))
            sleep 1
            echo -n "."
        done
        
        if [ $attempt -eq $max_attempts ]; then
            echo ""
            echo "⚠️  MinIO took too long to start. Please check: docker logs apartments-minio"
            exit 1
        fi
    fi
else
    echo "📦 MinIO container not found. Starting with docker-compose..."
    docker-compose up -d minio
    
    # Wait for MinIO to be healthy
    echo "⏳ Waiting for MinIO to be ready..."
    max_attempts=30
    attempt=0
    
    while [ $attempt -lt $max_attempts ]; do
        if curl -f http://localhost:9010/minio/health/live > /dev/null 2>&1; then
            echo "✅ MinIO is ready!"
            break
        fi
        attempt=$((attempt + 1))
        sleep 1
        echo -n "."
    done
    
    if [ $attempt -eq $max_attempts ]; then
        echo ""
        echo "⚠️  MinIO took too long to start. Please check: docker logs apartments-minio"
        exit 1
    fi
fi

# Ensure bucket exists
echo "📦 Ensuring bucket 'apartments' exists..."
docker exec apartments-minio mc alias set local http://localhost:9000 minioadmin minioadmin 2>/dev/null || true
docker exec apartments-minio mc mb local/apartments --ignore-existing 2>/dev/null || true
docker exec apartments-minio mc mb local/apartments-media --ignore-existing 2>/dev/null || true

# Set CORS for browser uploads (avoids CORS errors from localhost:9004)
echo "📦 Configuring CORS for browser uploads..."
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
CORS_FILE="${PROJECT_ROOT}/.minio-cors.json"
echo '{"CORSRules":[{"AllowedHeaders":["*"],"AllowedMethods":["GET","PUT","POST","DELETE","HEAD"],"AllowedOrigins":["http://localhost:9000","http://localhost:9001","http://localhost:9004","http://localhost:9005","http://127.0.0.1:9004"],"ExposeHeaders":["ETag"]}]}' > "$CORS_FILE"
docker cp "$CORS_FILE" apartments-minio:/tmp/cors.json 2>/dev/null && \
  docker exec apartments-minio mc cors set-json local/apartments /tmp/cors.json 2>/dev/null || true
docker cp "$CORS_FILE" apartments-minio:/tmp/cors.json 2>/dev/null && \
  docker exec apartments-minio mc cors set-json local/apartments-media /tmp/cors.json 2>/dev/null || true
rm -f "$CORS_FILE" 2>/dev/null || true

echo ""
echo "✅ MinIO is running!"
echo "   API: http://localhost:9010"
echo "   Console: http://localhost:9011 (login: minioadmin/minioadmin)"
echo ""
echo "💡 To start all services: docker-compose up -d"
echo "💡 To check MinIO status: docker ps | grep minio"
echo "💡 To view MinIO logs: docker logs apartments-minio"
