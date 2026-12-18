import Redis from 'ioredis';
import { config } from './config';

export const redis = new Redis(config.redisUrl, {
  enableReadyCheck: false,
  enableOfflineQueue: false, // Não trava promises se o Redis estiver indisponível
  connectTimeout: 2000,
  maxRetriesPerRequest: 1,
  retryStrategy(times) {
    if (times > 5) return null;
    return Math.min(times * 200, 2000);
  },
});

redis.on('error', (_err) => {
  // Tratamento silencioso para não poluir logs em caso de reconexão
});

export async function safeRedisGet(key: string): Promise<string | null> {
  try {
    return await redis.get(key);
  } catch {
    return null;
  }
}

export async function safeRedisSet(key: string, value: string, ttlSeconds: number = 60): Promise<void> {
  try {
    await redis.set(key, value, 'EX', ttlSeconds);
  } catch {
    // Ignora silenciosamente se o cache falhar
  }
}

export async function safeRedisDelPattern(pattern: string): Promise<void> {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch {
    // Ignora silenciosamente
  }
}
