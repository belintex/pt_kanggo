import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createRateLimit, resetRateLimitBuckets } from '../../src/infrastructure/middleware/rate-limit';
import { contextMiddleware } from '../../src/infrastructure/logger';
import { restMiddleware } from '../../src/infrastructure/middleware/rest';
import { errorMiddleware } from '../../src/shared/helpers/rest-error';
import { buildTestApp } from '../helpers/app';

describe('middleware', () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it('positive: X-Request-ID is always present and Accept-Language switches locale', async () => {
    const { app } = buildTestApp();
    const en = await request(app).get('/api/does-not-exist').set('Accept-Language', 'en');
    expect(en.headers['x-request-id']).toBeTruthy();
    expect(en.body.error).toMatch(/was not found|not found/i);

    const id = await request(app).get('/api/does-not-exist').set('Accept-Language', 'id');
    expect(id.headers['x-request-id']).toBeTruthy();
    expect(id.body.error).toMatch(/tidak ditemukan/i);
  });

  it('negative: unknown route returns 404 ROUTE_NOT_FOUND with standard envelope', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/unknown-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('NOT_FOUND');
    expect(res.body.request_id).toBeTruthy();
  });

  it('negative: malformed JSON body returns 400 not 500 or HTML', async () => {
    const { app } = buildTestApp();
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(String(res.headers['content-type'] ?? '')).toMatch(/json/i);
    expect(res.body.success).toBe(false);
  });

  it('negative: exceeding rate limit returns 429 with Retry-After', async () => {
    const tiny = createRateLimit(2, 60_000);
    const app = express();
    app.use(express.json());
    app.use(contextMiddleware());
    app.use(restMiddleware);
    app.post('/api/__rate_test', tiny, (_req, res) => res.rest.ok({ ok: true }));
    app.use(errorMiddleware);

    await request(app).post('/api/__rate_test');
    await request(app).post('/api/__rate_test');
    const limited = await request(app).post('/api/__rate_test');
    expect(limited.status).toBe(429);
    expect(limited.headers['retry-after']).toBeTruthy();
    expect(limited.body.code).toBe('RATE_LIMITED');
  });
});
