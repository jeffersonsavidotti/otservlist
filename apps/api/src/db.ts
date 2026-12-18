import { Pool } from 'pg';
import { config } from './config';

export const db = new Pool({
  connectionString: config.databaseUrl,
  max: 30,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

db.on('error', (err) => {
  console.error('[API Database Pool Error]:', err);
});
