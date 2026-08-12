import { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS } from '../../shared/common/response';
import { ERROR_CODES } from '../../shared/constant/strings';
import { restError } from '../../shared/helpers/rest-error';
import { config } from '../config';

type Bucket = {
  timestamps: number[];
};

const buckets = new Map<string, Bucket>();

function prune(bucket: Bucket, windowMs: number, now: number) {
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);
}

export function createRateLimit(max: number, windowMs = config.RATE_LIMIT_WINDOW_MS) {
  return function rateLimit(req: Request, res: Response, next: NextFunction) {
    const key = req.actor?.id ?? req.ip ?? 'anonymous';
    const now = Date.now();
    const bucket = buckets.get(key) ?? { timestamps: [] };
    prune(bucket, windowMs, now);

    if (bucket.timestamps.length >= max) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.rest.error(
        restError(
          HTTP_STATUS.TOO_MANY_REQUESTS,
          'COMMON.TOO_MANY_REQUESTS',
          ERROR_CODES.RATE_LIMITED,
          { retry_after: retryAfterSec },
        ),
      );
    }

    bucket.timestamps.push(now);
    buckets.set(key, bucket);
    return next();
  };
}

export const defaultRateLimit = createRateLimit(config.RATE_LIMIT_DEFAULT_MAX);
export const createTaskRateLimit = createRateLimit(config.RATE_LIMIT_CREATE_MAX);

/** Test helper: wipe all buckets between cases. */
export function resetRateLimitBuckets() {
  buckets.clear();
}
