import Redis from 'ioredis';
import { config } from './config';

export const redisConnection = new Redis(config.redisUrl, {
  maxRetriesPerRequest: null, // Obrigatório para BullMQ
  enableReadyCheck: false,
});

redisConnection.on('error', (err) => {
  console.error('[Redis Connection Error]:', err.message);
});
