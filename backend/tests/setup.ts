import { beforeEach } from 'vitest';
import { resetRateLimitBuckets } from '../src/infrastructure/middleware/rate-limit';

beforeEach(() => {
  resetRateLimitBuckets();
});
