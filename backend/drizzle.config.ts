import 'dotenv/config';
import type { Config } from 'drizzle-kit';

export default {
  schema: './src/adapter/repository/db/schema/index.ts',
  out: './database/migrations',
  dialect: 'mysql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'mysql://root:root@localhost:3306/task_management',
  },
  strict: true,
  verbose: true,
} satisfies Config;
