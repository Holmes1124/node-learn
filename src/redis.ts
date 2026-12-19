import { Redis } from "ioredis";
import { env } from "./config.js";

export const redis = new Redis(env.REDIS_URL);

export async function cacheGet<T>(key: string): Promise<T | null> {
  const raw = await redis.get(key);
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSec = 60,
): Promise<void> {
  await redis.set(key, JSON.stringify(value), "EX", ttlSec);
}

export async function cacheDel(...keys: string[]): Promise<void> {
  if (keys.length) await redis.del(...keys);
}
