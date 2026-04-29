import redis from "../config/redis";
import logger from "./logger";

// Lua script to ACQUIRE lock atomically: SET + EXPIRE in one command
const ACQUIRE_LOCK_SCRIPT = `
  if redis.call("SET", KEYS[1], ARGV[1], "NX", "PX", ARGV[2]) then
    return 1
  else
    return 0
  end
`;

// Lua script to RELEASE lock safely (ownership check)
const RELEASE_LOCK_SCRIPT = `
  if redis.call("GET", KEYS[1]) == ARGV[1] then
    return redis.call("DEL", KEYS[1])
  else
    return 0
  end
`;

/**
 * Acquires a distributed lock in Redis atomically via Lua script.
 * @param key The lock key (e.g., 'lock:station:{id}:{time}')
 * @param value Unique value to identify lock owner (e.g., requestId)
 * @param ttl Time to live in milliseconds (e.g., 3000 for 3s)
 * @returns true if lock acquired, false otherwise
 */
export const acquireLock = async (
  key: string,
  value: string,
  ttl: number = 3000,
): Promise<boolean> => {
  try {
    // ✅ Atomic SET + EXPIRE via Lua - bypasses all TS overload issues
    const result = await redis.eval(
      ACQUIRE_LOCK_SCRIPT,
      1, // number of keys
      key, // KEY[1] = lock key
      value, // ARGV[1] = owner value
      ttl.toString(), // ARGV[2] = TTL in ms (Redis expects string)
    );

    if (result === 1) {
      logger("debug", `Lock acquired: ${key}`);
      return true;
    }
    logger("warn", `Lock failed: ${key} (already held)`);
    return false;
  } catch (error) {
    logger("error", `Error acquiring lock ${key}`, error);
    return false;
  }
};

/**
 * Releases a distributed lock safely using Lua script.
 * Only deletes if the lock value matches (proves ownership).
 */
export const releaseLock = async (
  key: string,
  value: string,
): Promise<boolean> => {
  try {
    const result = await redis.eval(
      RELEASE_LOCK_SCRIPT,
      1, // number of keys
      key,
      value,
    );

    if (result === 1) {
      logger("debug", `Lock released: ${key}`);
      return true;
    }
    logger("warn", `Lock release failed: ${key} (not owned or expired)`);
    return false;
  } catch (error) {
    logger("error", `Error releasing lock ${key}`, error);
    return false;
  }
};
