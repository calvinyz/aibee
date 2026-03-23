import Redis from 'ioredis';
import type { Block } from '@/lib/db/schema';
import type { Category } from '@/lib/db/schema';

// Cache configuration
const CACHE_TTL = 5 * 60; // 5 minutes in seconds (Redis uses seconds for TTL)

// Create Redis client with error handling
// Supports both redis:// (without TLS) and rediss:// (with TLS) protocols
// Format: redis://[:password@]host[:port] or rediss://[:password@]host[:port]
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  enableOfflineQueue: false,
  connectTimeout: 10000,
  retryStrategy: (times) => {
    if (times > 3) {
      return null; // Stop retrying after 3 attempts
    }
    return Math.min(times * 50, 200); // Exponential backoff with max 200ms
  },
});

// Track connection state
let connectionPromise: Promise<void> | null = null;
let isConnecting = false;

redis.on('connect', () => {
  console.log('Redis cache connected successfully');
});

redis.on('error', (error) => {
  console.warn('Redis cache connection error:', error.message);
});

redis.on('close', () => {
  console.warn('Redis cache connection closed');
});

// Initialize connection on startup
async function ensureConnection(): Promise<void> {
  // If already connecting, wait for that promise
  if (connectionPromise) {
    return connectionPromise;
  }

  // If already connected, return immediately
  if (redis.status === 'ready') {
    return Promise.resolve();
  }

  // Start connecting
  isConnecting = true;
  connectionPromise = redis.connect()
    .then(() => {
      isConnecting = false;
    })
    .catch((error) => {
      console.warn('Failed to connect to Redis:', error.message);
      isConnecting = false;
      connectionPromise = null;
      throw error; // Re-throw to be caught by safeRedisOperation
    });

  return connectionPromise;
}

// Connect immediately on module load
if (redis.status !== 'ready') {
  ensureConnection().catch(() => {
    // Silently handle connection failure on module load
    // Subsequent requests will retry connection
  });
}

// Helper function to safely execute Redis operations
async function safeRedisOperation<T>(operation: () => Promise<T>, fallback: T): Promise<T> {
  try {
    // Ensure connection is established before operation
    await ensureConnection();
    return await operation();
  } catch (error) {
    console.warn('Redis operation failed, falling back:', error instanceof Error ? error.message : error);
    return fallback;
  }
}

// Helper function to serialize data
function serialize<T>(data: T): string {
  return JSON.stringify(data);
}

// Helper function to deserialize data
function deserialize<T>(data: string | null): T | null {
  if (!data) return null;
  try {
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

// Prefixes for different cache types
const BLOCK_PREFIX = 'block:';
const CATEGORY_PREFIX = 'category:';
const OWNERSHIP_PREFIX = 'ownership:';

export const BlockCache = {
  // Essential blocks cache
  getEssentialBlocks: async (): Promise<Block[] | null> => {
    return safeRedisOperation(async () => {
      const data = await redis.get(`${BLOCK_PREFIX}essential`);
      return deserialize<Block[]>(data);
    }, null);
  },
  setEssentialBlocks: async (blocks: Block[]): Promise<void> => {
    await safeRedisOperation(async () => {
      await redis.setex(`${BLOCK_PREFIX}essential`, CACHE_TTL, serialize(blocks));
    }, undefined);
  },

  // Blocks by type cache
  getBlocksByTypes: async (types: string[]): Promise<Block[] | null> => {
    return safeRedisOperation(async () => {
      const key = `${BLOCK_PREFIX}types:${types.sort().join(',')}`;
      const data = await redis.get(key);
      return deserialize<Block[]>(data);
    }, null);
  },
  setBlocksByTypes: async (types: string[], blocks: Block[]): Promise<void> => {
    await safeRedisOperation(async () => {
      const key = `${BLOCK_PREFIX}types:${types.sort().join(',')}`;
      await redis.setex(key, CACHE_TTL, serialize(blocks));
    }, undefined);
  },

  // Clear cache
  clear: async (): Promise<void> => {
    await safeRedisOperation(async () => {
      const keys = await redis.keys(`${BLOCK_PREFIX}*`);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    }, undefined);
  },
};

export const CategoryCache = {
  // Visible categories cache
  getVisibleCategories: async (): Promise<Category[] | null> => {
    return safeRedisOperation(async () => {
      const data = await redis.get(`${CATEGORY_PREFIX}visible`);
      return deserialize<Category[]>(data);
    }, null);
  },
  setVisibleCategories: async (categories: Category[]): Promise<void> => {
    await safeRedisOperation(async () => {
      await redis.setex(`${CATEGORY_PREFIX}visible`, CACHE_TTL, serialize(categories));
    }, undefined);
  },

  // Clear cache
  clear: async (): Promise<void> => {
    await safeRedisOperation(async () => {
      const keys = await redis.keys(`${CATEGORY_PREFIX}*`);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    }, undefined);
  },
};

export const ProjectCache = {
  // Project ownership cache
  getOwnership: async (projectId: string, userId: string): Promise<boolean | null> => {
    return safeRedisOperation(async () => {
      const key = `${OWNERSHIP_PREFIX}${projectId}:${userId}`;
      const data = await redis.get(key);
      return deserialize<boolean>(data);
    }, null);
  },
  setOwnership: async (projectId: string, userId: string, isOwner: boolean): Promise<void> => {
    await safeRedisOperation(async () => {
      const key = `${OWNERSHIP_PREFIX}${projectId}:${userId}`;
      await redis.setex(key, CACHE_TTL, serialize(isOwner));
    }, undefined);
  },

  // Clear cache
  clear: async (): Promise<void> => {
    await safeRedisOperation(async () => {
      const keys = await redis.keys(`${OWNERSHIP_PREFIX}*`);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    }, undefined);
  },
};

// Export function to clear all caches
export async function clearAllCaches(): Promise<void> {
  await Promise.all([
    BlockCache.clear(),
    CategoryCache.clear(),
    ProjectCache.clear(),
  ]);
  console.log('All server caches cleared');
}

// Export Redis client for advanced usage if needed
export { redis };