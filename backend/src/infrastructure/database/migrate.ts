import path from 'path';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { db, closeDatabase } from './client';
import { log } from '../logger';

async function main() {
  const migrationsFolder = path.resolve(process.cwd(), 'database/migrations');
  log.info({ migrationsFolder }, 'applying migrations');
  await migrate(db, { migrationsFolder });
  log.info('migrations applied');
  await closeDatabase();
}

main().catch(async (err) => {
  log.fatal({ err }, 'migration failed');
  await closeDatabase().catch(() => undefined);
  process.exit(1);
});
