#!/bin/bash

# Script to restart MinIO and optionally Docker
# Usage:
#   ./restart-minio.sh          # Restart only MinIO
#   ./restart-minio.sh --docker # Restart Docker Desktop first, then MinIO

set -e

RESTART_DOCKER=false

# Parse arguments
if [[ "$1" == "--docker" ]] || [[ "$1" == "-d" ]]; then
    RESTART_DOCKER=true
fi

echo "🔄 Restarting MinIO..."

# Restart Docker Desktop if requested
if [ "$RESTART_DOCKER" = true ]; then
    echo "🐳 Restarting Docker Desktop..."
    
    # Check if Docker Desktop is running
    if docker info > /dev/null 2>&1; then
        echo "   Stopping Docker Desktop..."
        # On macOS, we can try to quit Docker Desktop
        if [[ "$OSTYPE" == "darwin"* ]]; then
            osascript -e 'quit app "Docker"' 2>/dev/null || true
            echo "   Waiting for Docker to stop..."
            sleep 5
        fi
    fi
    
    echo "   Starting Docker Desktop..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        open -a Docker
        echo "   Waiting for Docker to start..."
        max_attempts=60
        attempt=0
        while [ $attempt -lt $max_attempts ]; do
            if docker info > /dev/null 2>&1; then
                echo "   ✅ Docker is running!"
                break
            fi
            attempt=$((attempt + 1))
            sleep 1
            echo -n "."
        done
        echo ""
        
        if [ $attempt -eq $max_attempts ]; then
            echo "❌ Docker took too long to start. Please start Docker Desktop manually."
            exit 1
        fi
    else
        echo "   Please start Docker Desktop manually on your system."
        read -p "   Press Enter when Docker is running..."
    fi
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop first."
    exit 1
fi

# Stop MinIO if it's running
if docker ps | grep -q apartments-minio; then
    echo "🛑 Stopping MinIO container..."
    docker stop apartments-minio
    sleep 2
fi

# Start MinIO
echo "🚀 Starting MinIO container..."
if docker ps -a | grep -q apartments-minio; then
    docker start apartments-minio
else
    docker-compose up -d minio
fi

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

# Ensure bucket exists
echo "📦 Ensuring bucket 'apartments' exists..."
docker exec apartments-minio mc alias set local http://localhost:9000 minioadmin minioadmin 2>/dev/null || true
docker exec apartments-minio mc mb local/apartments --ignore-existing 2>/dev/null || true

echo ""
echo "✅ MinIO has been restarted successfully!"
echo "   API: http://localhost:9010"
echo "   Console: http://localhost:9011 (login: minioadmin/minioadmin)"
echo ""
echo "💡 To check MinIO status: docker ps | grep minio"
echo "💡 To view MinIO logs: docker logs apartments-minio"
echo "💡 To restart all services: docker-compose restart"
