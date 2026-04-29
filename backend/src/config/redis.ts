import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

// FIXED: Use UPSTASH_REDIS_URL (standard Redis protocol) instead of REST URL
// Get this from Upstash Console → "Redis Connect" → "Node.js" connection string
const redisUrl =
  process.env.UPSTASH_REDIS_URL || process.env.UPSTASH_REDIS_REST_URL;

if (!redisUrl) {
  throw new Error("UPSTASH_REDIS_URL or UPSTASH_REDIS_REST_URL must be set");
}

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: null, // Required for Upstash
  tls: {
    rejectUnauthorized: false, // Required for Upstash TLS
  },
  // Optional: Add connection timeout for production
  connectTimeout: 10000,
  retryStrategy: (times) => {
    if (times > 10) return null; // Stop retrying after 10 attempts
    return Math.min(times * 50, 2000);
  },
});

export const checkRedisHealth = async () => {
  try {
    await redis.ping();
    return true;
  } catch (error) {
    console.error("Redis health check failed:", error);
    return false;
  }
};

export default redis;
