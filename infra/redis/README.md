# redis

Redis instance for AIBEE — used for block catalog caching, session storage, and API rate limiting.

Configured with AOF + RDB persistence, LRU eviction (`allkeys-lru`, 512mb cap), and keyspace notifications for cache invalidation.

## Setup

```bash
cp .env.example .env
docker-compose up -d
```
