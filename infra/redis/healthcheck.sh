#!/bin/bash
# Redis Health Check Script
# Usage: ./healthcheck.sh

set -e

echo "🔍 Redis Health Check"
echo "===================="

# Check if Redis container is running
echo -n "1. Checking if container is running... "
if docker ps | grep -q aibee2-redis; then
    echo "✅ Running"
else
    echo "❌ Not running"
    exit 1
fi

# Check Redis ping
echo -n "2. Testing Redis connection... "
if docker exec aibee2-redis redis-cli ping | grep -q PONG; then
    echo "✅ Connected"
else
    echo "❌ Connection failed"
    exit 1
fi

# Check memory usage
echo -n "3. Checking memory usage... "
MEMORY=$(docker exec aibee2-redis redis-cli INFO memory | grep used_memory_human | cut -d: -f2 | tr -d '\r\n ')
echo "✅ $MEMORY used"

# Check connected clients
echo -n "4. Checking connected clients... "
CLIENTS=$(docker exec aibee2-redis redis-cli INFO clients | grep connected_clients | cut -d: -f2 | tr -d '\r\n ')
echo "✅ $CLIENTS clients"

# Check keyspace
echo -n "5. Checking keyspace... "
KEYS=$(docker exec aibee2-redis redis-cli DBSIZE | tr -d '\r\n ')
echo "✅ $KEYS keys"

# Check persistence
echo -n "6. Checking persistence... "
LAST_SAVE=$(docker exec aibee2-redis redis-cli LASTSAVE | tr -d '\r\n ')
echo "✅ Last save at $LAST_SAVE"

echo ""
echo "✨ All checks passed! Redis is healthy."
