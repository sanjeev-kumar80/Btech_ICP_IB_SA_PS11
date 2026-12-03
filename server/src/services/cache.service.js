import { createHash } from "node:crypto";
import { createClient } from "redis";
import { env } from "../config/env.js";

const CACHE_PREFIX = "munim:v1";
const MAX_LOCAL_ENTRIES = 1_000;
const localCache = new Map();
let redisClientPromise;
let redisRetryAfter = 0;

function stableKey(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

async function getRedisClient() {
  if (!env.REDIS_URL || Date.now() < redisRetryAfter) return null;
  if (!redisClientPromise) {
    redisClientPromise = (async () => {
      const client = createClient({ url: env.REDIS_URL });
      client.on("error", (error) => console.warn("Redis cache connection issue:", error.message));
      await client.connect();
      return client;
    })().catch((error) => {
      redisClientPromise = null;
      redisRetryAfter = Date.now() + 10_000;
      console.warn("Redis cache unavailable; using in-memory cache:", error.message);
      return null;
    });
  }
  return redisClientPromise;
}

function readLocal(key) {
  const cached = localCache.get(key);
  if (!cached) return undefined;
  if (cached.expiresAt <= Date.now()) {
    localCache.delete(key);
    return undefined;
  }
  localCache.delete(key);
  localCache.set(key, cached);
  return cached.value;
}

function writeLocal(key, value, ttlSeconds) {
  localCache.delete(key);
  localCache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1_000 });
  while (localCache.size > MAX_LOCAL_ENTRIES) localCache.delete(localCache.keys().next().value);
}

export async function cacheAside({ ownerId, namespace, params = {}, ttlSeconds = 15, load }) {
  const scope = String(ownerId);
  const key = `${CACHE_PREFIX}:${scope}:${namespace}:${stableKey(params)}`;
  const redis = await getRedisClient();

  if (redis) {
    try {
      const cached = await redis.get(key);
      if (cached !== null) return JSON.parse(cached);
    } catch (error) {
      console.warn("Redis cache read failed; using in-memory cache:", error.message);
    }
  }

  const localValue = readLocal(key);
  if (localValue !== undefined) return localValue;

  const value = await load();
  writeLocal(key, value, ttlSeconds);
  if (redis) {
    try { await redis.set(key, JSON.stringify(value), { EX: ttlSeconds }); }
    catch (error) { console.warn("Redis cache write failed:", error.message); }
  }
  return value;
}

export async function invalidateOwnerCache(ownerId) {
  const scope = String(ownerId);
  const ownerPrefix = `${CACHE_PREFIX}:${scope}:`;
  for (const key of localCache.keys()) if (key.startsWith(ownerPrefix)) localCache.delete(key);

  const redis = await getRedisClient();
  if (!redis) return;
  try {
    const keys = [];
    for await (const batch of redis.scanIterator({ MATCH: `${ownerPrefix}*`, COUNT: 100 })) {
      if (Array.isArray(batch)) keys.push(...batch);
      else keys.push(batch);
      if (keys.length >= 500) {
        await redis.del(keys.splice(0, keys.length));
      }
    }
    if (keys.length) await redis.del(keys);
  } catch (error) {
    console.warn("Redis cache invalidation failed:", error.message);
  }
}

export async function closeCache() {
  const redis = await redisClientPromise;
  if (redis?.isOpen) await redis.quit();
  redisClientPromise = null;
}
