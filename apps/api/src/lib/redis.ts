/**
 * Redis access with a graceful in-memory fallback for local development.
 * Production (Upstash) gets real Redis; a dev machine without Redis still
 * runs the full product — presence and debounce keys just live in-process.
 *
 * Only the small key-value surface FlowBoard needs is abstracted here.
 * Pub/sub for the Socket.IO adapter uses raw ioredis clients (see sockets/).
 */
import { Redis } from "ioredis";
import { env, features } from "../config/env";
import { logger } from "./logger";

export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  /** Set only when the key doesn't exist. Returns true when acquired. */
  setnx(key: string, value: string, ttlSeconds: number): Promise<boolean>;
  hgetall(key: string): Promise<Record<string, string>>;
  hset(key: string, field: string, value: string): Promise<void>;
  hdel(key: string, field: string): Promise<void>;
  expire(key: string, ttlSeconds: number): Promise<void>;
}

class MemoryStore implements KeyValueStore {
  private values = new Map<string, string>();
  private hashes = new Map<string, Map<string, string>>();
  private timers = new Map<string, NodeJS.Timeout>();

  private touchTtl(key: string, ttlSeconds?: number): void {
    const existing = this.timers.get(key);
    if (existing) clearTimeout(existing);
    if (ttlSeconds && ttlSeconds > 0) {
      const timer = setTimeout(() => {
        this.values.delete(key);
        this.hashes.delete(key);
        this.timers.delete(key);
      }, ttlSeconds * 1000);
      timer.unref();
      this.timers.set(key, timer);
    }
  }

  async get(key: string): Promise<string | null> {
    return this.values.get(key) ?? null;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    this.values.set(key, value);
    this.touchTtl(key, ttlSeconds);
  }

  async del(key: string): Promise<void> {
    this.values.delete(key);
    this.hashes.delete(key);
    this.touchTtl(key);
  }

  async setnx(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    if (this.values.has(key)) return false;
    await this.set(key, value, ttlSeconds);
    return true;
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return Object.fromEntries(this.hashes.get(key) ?? []);
  }

  async hset(key: string, field: string, value: string): Promise<void> {
    const hash = this.hashes.get(key) ?? new Map<string, string>();
    hash.set(field, value);
    this.hashes.set(key, hash);
  }

  async hdel(key: string, field: string): Promise<void> {
    this.hashes.get(key)?.delete(field);
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    this.touchTtl(key, ttlSeconds);
  }
}

class RedisStore implements KeyValueStore {
  constructor(private readonly client: Redis) {}

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds && ttlSeconds > 0) await this.client.set(key, value, "EX", ttlSeconds);
    else await this.client.set(key, value);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async setnx(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    const result = await this.client.set(key, value, "EX", ttlSeconds, "NX");
    return result === "OK";
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    return this.client.hgetall(key);
  }

  async hset(key: string, field: string, value: string): Promise<void> {
    await this.client.hset(key, field, value);
  }

  async hdel(key: string, field: string): Promise<void> {
    await this.client.hdel(key, field);
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    await this.client.expire(key, ttlSeconds);
  }
}

function createRedisClient(): Redis {
  const client = new Redis(env.REDIS_URL as string, {
    maxRetriesPerRequest: 3,
    lazyConnect: false,
    enableAutoPipelining: true,
  });
  client.on("error", (err) => logger.error("Redis error", { error: err.message }));
  client.on("connect", () => logger.info("Redis connected"));
  return client;
}

/** Raw client for the Socket.IO adapter (null when Redis is not configured). */
export const redisClient: Redis | null = features.redis ? createRedisClient() : null;

export const kv: KeyValueStore = redisClient ? new RedisStore(redisClient) : new MemoryStore();

if (!features.redis) {
  logger.warn("REDIS_URL not set — using in-memory store (fine for single-instance dev)");
}

export async function closeRedis(): Promise<void> {
  if (redisClient) await redisClient.quit();
}

export async function pingRedis(): Promise<boolean> {
  if (!redisClient) return true; // memory store is always "up"
  try {
    return (await redisClient.ping()) === "PONG";
  } catch {
    return false;
  }
}
