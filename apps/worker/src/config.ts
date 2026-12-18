import dotenv from 'dotenv';
dotenv.config();

export const config = {
  databaseUrl: process.env.DATABASE_URL || 'postgres://otserv_admin:otserv_password@localhost:5432/otservlist',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  crawlIntervalSeconds: Number(process.env.CRAWL_INTERVAL_SECONDS || 90),
  workerConcurrency: Number(process.env.WORKER_CONCURRENCY || 30),
  probeTimeoutMs: Number(process.env.PROBE_TIMEOUT_MS || 4000),
  geoIpDbPath: process.env.GEOIP_DB_PATH || 'data/GeoLite2-City.mmdb',
};
