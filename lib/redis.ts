import Redis from "ioredis";
import { env } from "./env";

// Create Redis client
export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: true,
});

// Redis connection handlers
redis.on("connect", () => {
  console.log("✅ Redis connected");
});

redis.on("error", (err) => {
  console.error("❌ Redis connection error:", err);
});

// Helper functions for common operations
export const redisHelpers = {
  // Set with expiration (in seconds)
  async setEx(key: string, value: string, ttl: number) {
    return redis.setex(key, ttl, value);
  },

  // Get value
  async get(key: string) {
    return redis.get(key);
  },

  // Delete key
  async del(key: string) {
    return redis.del(key);
  },

  // Set JSON with expiration
  async setJSON(key: string, value: any, ttl?: number) {
    const json = JSON.stringify(value);
    if (ttl) {
      return redis.setex(key, ttl, json);
    }
    return redis.set(key, json);
  },

  // Get JSON
  async getJSON<T>(key: string): Promise<T | null> {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  },

  // Pub/Sub
  async publish(channel: string, message: string) {
    return redis.publish(channel, message);
  },

  // Hash operations
  async hset(key: string, field: string, value: string) {
    return redis.hset(key, field, value);
  },

  async hget(key: string, field: string) {
    return redis.hget(key, field);
  },

  async hgetall(key: string) {
    return redis.hgetall(key);
  },
};

export default redis;
