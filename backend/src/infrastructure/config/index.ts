import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env.local'), override: true });

export interface EnvConfig {
  SERVICE_NAME: string;
  NODE_ENV: 'development' | 'production' | 'staging' | 'test';
  PORT: number;
  LOG_LEVEL: string;

  DATABASE_URL: string;
  DB_POOL_MAX: number;
  DB_CONNECT_TIMEOUT_MS: number;

  JWT_SECRET: string;
  ACCESS_TOKEN_TTL_MINUTES: number;
  REFRESH_TOKEN_TTL_DAYS: number;
  BCRYPT_ROUNDS: number;

  RATE_LIMIT_WINDOW_MS: number;
  RATE_LIMIT_CREATE_MAX: number;
  RATE_LIMIT_DEFAULT_MAX: number;

  CORS_ORIGIN: string[];
  CORS_CREDENTIALS: boolean;
}

const DEFAULT_JWT_SECRET = 'change-me-please-use-a-long-random-string';

function num(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function corsOrigins(value: string | undefined): string[] {
  if (!value || value.trim() === '' || value.trim() === '*') return ['*'];
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function loadEnv(): EnvConfig {
  const NODE_ENV = (process.env.NODE_ENV as EnvConfig['NODE_ENV']) ?? 'development';
  const JWT_SECRET = process.env.JWT_SECRET ?? DEFAULT_JWT_SECRET;

  if (NODE_ENV === 'production' && (JWT_SECRET === DEFAULT_JWT_SECRET || JWT_SECRET.length < 32)) {
    throw new Error(
      'JWT_SECRET must be set to a unique value of at least 32 characters in production',
    );
  }

  const DATABASE_URL = process.env.DATABASE_URL ?? '';
  if (!DATABASE_URL && NODE_ENV !== 'test') {
    throw new Error('DATABASE_URL is required');
  }

  return {
    SERVICE_NAME: process.env.SERVICE_NAME ?? 'task-management-api',
    NODE_ENV,
    PORT: num(process.env.PORT, 3000),
    LOG_LEVEL: process.env.LOG_LEVEL || 'info',

    DATABASE_URL,
    DB_POOL_MAX: num(process.env.DB_POOL_MAX, 10),
    DB_CONNECT_TIMEOUT_MS: num(process.env.DB_CONNECT_TIMEOUT_MS, 5000),

    JWT_SECRET,
    ACCESS_TOKEN_TTL_MINUTES: num(process.env.ACCESS_TOKEN_TTL_MINUTES, 15),
    REFRESH_TOKEN_TTL_DAYS: num(process.env.REFRESH_TOKEN_TTL_DAYS, 7),
    BCRYPT_ROUNDS: num(process.env.BCRYPT_ROUNDS, 10),

    RATE_LIMIT_WINDOW_MS: num(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
    RATE_LIMIT_CREATE_MAX: num(process.env.RATE_LIMIT_CREATE_MAX, 30),
    RATE_LIMIT_DEFAULT_MAX: num(process.env.RATE_LIMIT_DEFAULT_MAX, 120),

    CORS_ORIGIN: corsOrigins(process.env.CORS_ORIGIN),
    CORS_CREDENTIALS: bool(process.env.CORS_CREDENTIALS, false),
  };
}

export const config = loadEnv();
