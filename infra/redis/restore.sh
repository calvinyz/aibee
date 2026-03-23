#!/bin/bash
# Redis Restore Script
# Usage: ./restore.sh <backup-file.tar.gz>

set -e

if [ -z "$1" ]; then
    echo "❌ Error: Please provide a backup file"
    echo "Usage: ./restore.sh <backup-file.tar.gz>"
    echo ""
    echo "Available backups:"
    ls -lh ./backup/*.tar.gz 2>/dev/null || echo "  No backups found"
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Error: Backup file not found: $BACKUP_FILE"
    exit 1
fi

echo "⚠️  Redis Restore Utility"
echo "========================="
echo ""
echo "This will REPLACE all current Redis data with the backup:"
echo "  $BACKUP_FILE"
echo ""
read -p "Are you sure you want to continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Restore cancelled."
    exit 0
fi

TEMP_DIR=$(mktemp -d)
trap "rm -rf $TEMP_DIR" EXIT

# Extract backup
echo "1. Extracting backup..."
tar -xzf "$BACKUP_FILE" -C "$TEMP_DIR"

# Stop Redis
echo "2. Stopping Redis..."
docker-compose stop redis

# Backup current data (just in case)
SAFETY_BACKUP="./data/backup-before-restore-$(date +%Y%m%d_%H%M%S)"
if [ -f "./data/dump.rdb" ]; then
    echo "3. Creating safety backup of current data..."
    mkdir -p "$SAFETY_BACKUP"
    cp ./data/dump.rdb "$SAFETY_BACKUP/" 2>/dev/null || true
    cp ./data/appendonly.aof "$SAFETY_BACKUP/" 2>/dev/null || true
    echo "   ✅ Current data backed up to: $SAFETY_BACKUP"
fi

# Copy backup files to data directory
echo "4. Restoring backup files..."
cp "$TEMP_DIR"/*.rdb ./data/dump.rdb 2>/dev/null || true
cp "$TEMP_DIR"/*.aof ./data/appendonly.aof 2>/dev/null || true

# Start Redis
echo "5. Starting Redis..."
docker-compose start redis

# Wait for Redis to be ready
echo "6. Waiting for Redis to be ready..."
for i in {1..30}; do
    if docker exec aibee2-redis redis-cli ping > /dev/null 2>&1; then
        echo "   ✅ Redis is ready"
        break
    fi
    sleep 1
done

# Verify restore
echo "7. Verifying restore..."
KEYS=$(docker exec aibee2-redis redis-cli DBSIZE | tr -d '\r\n ')
MEMORY=$(docker exec aibee2-redis redis-cli INFO memory | grep used_memory_human | cut -d: -f2 | tr -d '\r\n ')

echo ""
echo "✅ Restore completed successfully!"
echo "   Keys restored: $KEYS"
echo "   Memory used: $MEMORY"
echo ""
echo "If something went wrong, your previous data is at:"
echo "   $SAFETY_BACKUP"
