import { createPool, Pool } from 'mysql2/promise';
import { drizzle, MySql2Database } from 'drizzle-orm/mysql2';
import * as schema from '../../adapter/repository/db/schema';
import { config } from '../config';
import { log } from '../logger';

export const pool: Pool = createPool({
  uri: config.DATABASE_URL || undefined,
  connectionLimit: config.DB_POOL_MAX,
  connectTimeout: config.DB_CONNECT_TIMEOUT_MS,
  waitForConnections: true,
  enableKeepAlive: true,
});

pool.on('connection', () => {
  // no-op; available for instrumentation
});

export const db: MySql2Database<typeof schema> = drizzle(pool, { schema, mode: 'default' });

export type Database = typeof db;

export async function closeDatabase(): Promise<void> {
  await pool.end();
}

export async function pingDatabase(): Promise<boolean> {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    return true;
  } catch (err) {
    log.error({ err }, 'database ping failed');
    return false;
  }
}
