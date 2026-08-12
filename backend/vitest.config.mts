import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.spec.ts'],
    setupFiles: ['tests/setup.ts'],
    globals: false,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      JWT_SECRET: 'test-jwt-secret-at-least-32-characters-long',
      DATABASE_URL: 'mysql://root:root@127.0.0.1:3306/task_management_test',
      SERVICE_NAME: 'task-management-api',
      RATE_LIMIT_WINDOW_MS: '60000',
      RATE_LIMIT_DEFAULT_MAX: '1000',
      RATE_LIMIT_CREATE_MAX: '1000',
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
