#!/bin/bash
# Redis Backup Script
# Usage: ./backup.sh [backup-name]

set -e

BACKUP_DIR="./backup"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME=${1:-"redis-backup-$TIMESTAMP"}

echo "📦 Redis Backup Utility"
echo "======================="

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Trigger Redis background save
echo "1. Triggering Redis BGSAVE..."
docker exec aibee2-redis redis-cli BGSAVE > /dev/null

# Wait for save to complete
echo "2. Waiting for save to complete..."
sleep 2

while true; do
    SAVE_STATUS=$(docker exec aibee2-redis redis-cli LASTSAVE)
    sleep 1
    NEW_SAVE_STATUS=$(docker exec aibee2-redis redis-cli LASTSAVE)

    if [ "$SAVE_STATUS" -eq "$NEW_SAVE_STATUS" ]; then
        break
    fi
done

echo "3. Save completed!"

# Copy RDB file
echo "4. Copying RDB snapshot..."
docker cp aibee2-redis:/data/dump.rdb "$BACKUP_DIR/${BACKUP_NAME}.rdb"

# Copy AOF file if it exists
echo "5. Copying AOF file..."
if docker exec aibee2-redis test -f /data/appendonly.aof; then
    docker cp aibee2-redis:/data/appendonly.aof "$BACKUP_DIR/${BACKUP_NAME}.aof"
    echo "   ✅ AOF backed up"
else
    echo "   ⚠️  AOF file not found (may be disabled)"
fi

# Compress backup
echo "6. Compressing backup..."
tar -czf "$BACKUP_DIR/${BACKUP_NAME}.tar.gz" -C "$BACKUP_DIR" "${BACKUP_NAME}.rdb" "${BACKUP_NAME}.aof" 2>/dev/null || \
tar -czf "$BACKUP_DIR/${BACKUP_NAME}.tar.gz" -C "$BACKUP_DIR" "${BACKUP_NAME}.rdb"

# Remove uncompressed files
rm -f "$BACKUP_DIR/${BACKUP_NAME}.rdb" "$BACKUP_DIR/${BACKUP_NAME}.aof"

# Get backup size
BACKUP_SIZE=$(du -h "$BACKUP_DIR/${BACKUP_NAME}.tar.gz" | cut -f1)

echo ""
echo "✅ Backup completed successfully!"
echo "   Location: $BACKUP_DIR/${BACKUP_NAME}.tar.gz"
echo "   Size: $BACKUP_SIZE"
echo ""
echo "To restore this backup:"
echo "   ./restore.sh $BACKUP_DIR/${BACKUP_NAME}.tar.gz"
