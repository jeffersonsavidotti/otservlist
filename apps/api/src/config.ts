import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || 'postgres://otserv_admin:otserv_password@localhost:5432/otservlist',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtSecret: process.env.JWT_SECRET || 'otservlist-super-secret-jwt-key-2026',
  jwtExpiresIn: '7d',
  pixWebhookSecret: process.env.PIX_WEBHOOK_SECRET || 'pix-secret-webhook-key',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
};
