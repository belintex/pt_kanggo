import { NextFunction, Request, Response } from 'express';
import { HTTP_STATUS } from '../../shared/common/response';
import { ERROR_CODES } from '../../shared/constant/strings';
import { restError } from '../../shared/helpers/rest-error';
import { config } from '../config';

type Bucket = {
  timestamps: number[];
};

type RateLimitOptions = {
  /** Bucket namespace so different limiters never share counters. */
  name: string;
};

const buckets = new Map<string, Bucket>();

function prune(bucket: Bucket, windowMs: number, now: number) {
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);
}

/**
 * Authenticated requests are keyed by actor id.
 * Public / unsigned requests (no JWT, no signature) are keyed by
 * IP + User-Agent + matched route so shared NAT IPs and unrelated
 * endpoints do not consume each other's quota.
 */
function buildKey(req: Request, name: string): string {
  if (req.actor?.id) {
    return `${name}:user:${req.actor.id}`;
  }

  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const ua = (req.get('user-agent') ?? 'unknown').slice(0, 120);
  const routePath =
    typeof req.route?.path === 'string'
      ? `${req.baseUrl}${req.route.path}`
      : `${req.baseUrl}${req.path}`;

  return `${name}:ip:${ip}|ua:${ua}|route:${req.method}:${routePath}`;
}

export function createRateLimit(
  max: number,
  windowMs = config.RATE_LIMIT_WINDOW_MS,
  options: Partial<RateLimitOptions> = {},
) {
  const name = options.name ?? 'default';

  return function rateLimit(req: Request, res: Response, next: NextFunction) {
    const key = buildKey(req, name);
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

export const defaultRateLimit = createRateLimit(config.RATE_LIMIT_DEFAULT_MAX, config.RATE_LIMIT_WINDOW_MS, {
  name: 'default',
});

/** For public endpoints without JWT / signature auth. */
export const publicRateLimit = createRateLimit(config.RATE_LIMIT_DEFAULT_MAX, config.RATE_LIMIT_WINDOW_MS, {
  name: 'public',
});

export const createTaskRateLimit = createRateLimit(config.RATE_LIMIT_CREATE_MAX, config.RATE_LIMIT_WINDOW_MS, {
  name: 'task-create',
});

/** Test helper: wipe all buckets between cases. */
export function resetRateLimitBuckets() {
  buckets.clear();
}
