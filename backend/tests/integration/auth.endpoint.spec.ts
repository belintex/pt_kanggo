import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { hashRefreshToken } from '../../src/domain/usecases/auth.usecase';
import { makeAccessToken, makeExpiredAccessToken } from '../helpers/auth';
import { buildTestApp } from '../helpers/app';

describe('POST /api/auth/register', () => {
  it('positive: returns 201 with token pair and never leaks password_hash', async () => {
    const { app } = buildTestApp();
    const res = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'demo@kanggo.test',
      password: 'demo1234',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.access_token).toBeTruthy();
    expect(res.body.data.refresh_token).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain('password_hash');
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('negative: invalid email format returns 422 on field email', async () => {
    const { app } = buildTestApp();
    const res = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'not-an-email',
      password: 'demo1234',
    });
    expect(res.status).toBe(422);
    expect(res.body.details.issues[0].field).toBe('email');
  });

  it('negative: password shorter than 8 returns 422 on field password', async () => {
    const { app } = buildTestApp();
    const res = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'demo2@kanggo.test',
      password: 'short',
    });
    expect(res.status).toBe(422);
    expect(res.body.details.issues.some((i: { field: string }) => i.field === 'password')).toBe(
      true,
    );
  });

  it('negative: duplicate email returns 409 EMAIL_ALREADY_REGISTERED', async () => {
    const { app } = buildTestApp();
    await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'dup@kanggo.test',
      password: 'demo1234',
    });
    const res = await request(app).post('/api/auth/register').send({
      name: 'Demo 2',
      email: 'dup@kanggo.test',
      password: 'demo1234',
    });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_ALREADY_REGISTERED');
  });
});

describe('POST /api/auth/login', () => {
  it('positive: returns 200 with token pair and user profile', async () => {
    const { app } = buildTestApp();
    await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'login@kanggo.test',
      password: 'demo1234',
    });
    const res = await request(app).post('/api/auth/login').send({
      email: 'login@kanggo.test',
      password: 'demo1234',
    });
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('login@kanggo.test');
    expect(res.body.data.access_token).toBeTruthy();
  });

  it('negative: wrong password returns 401 INVALID_CREDENTIALS', async () => {
    const { app } = buildTestApp();
    await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'login2@kanggo.test',
      password: 'demo1234',
    });
    const res = await request(app).post('/api/auth/login').send({
      email: 'login2@kanggo.test',
      password: 'wrongpass',
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('negative: unknown email returns identical 401 message', async () => {
    const { app } = buildTestApp();
    await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'known@kanggo.test',
      password: 'demo1234',
    });
    const wrongPw = await request(app).post('/api/auth/login').send({
      email: 'known@kanggo.test',
      password: 'wrongpass',
    });
    const missing = await request(app).post('/api/auth/login').send({
      email: 'missing@kanggo.test',
      password: 'demo1234',
    });
    expect(missing.status).toBe(401);
    expect(missing.body.error).toBe(wrongPw.body.error);
    expect(missing.body.code).toBe(wrongPw.body.code);
  });

  it('negative: body without password returns 422', async () => {
    const { app } = buildTestApp();
    const res = await request(app).post('/api/auth/login').send({
      email: 'login@kanggo.test',
    });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/auth/refresh', () => {
  it('positive: returns a different refresh token (rotation works)', async () => {
    const { app } = buildTestApp();
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'refresh@kanggo.test',
      password: 'demo1234',
    });
    const oldRefresh = registered.body.data.refresh_token;
    const res = await request(app).post('/api/auth/refresh').send({ refresh_token: oldRefresh });
    expect(res.status).toBe(200);
    expect(res.body.data.refresh_token).not.toBe(oldRefresh);
  });

  it('negative: reusing a rotated token revokes the family', async () => {
    const { app } = buildTestApp();
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'reuse@kanggo.test',
      password: 'demo1234',
    });
    const oldRefresh = registered.body.data.refresh_token;
    const rotated = await request(app).post('/api/auth/refresh').send({ refresh_token: oldRefresh });
    const reuse = await request(app).post('/api/auth/refresh').send({ refresh_token: oldRefresh });
    expect(reuse.status).toBe(401);
    const next = await request(app)
      .post('/api/auth/refresh')
      .send({ refresh_token: rotated.body.data.refresh_token });
    expect(next.status).toBe(401);
  });

  it('negative: random string that belongs to nobody returns 401', async () => {
    const { app } = buildTestApp();
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refresh_token: 'definitely-not-a-real-token' });
    expect(res.status).toBe(401);
  });

  it('negative: expired refresh token returns 401', async () => {
    const { app, authRepo } = buildTestApp();
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'expired-rt@kanggo.test',
      password: 'demo1234',
    });
    const plain = registered.body.data.refresh_token as string;
    const stored = await authRepo.FindRefreshTokenByHash(hashRefreshToken(plain));
    stored!.expiresAt = new Date(Date.now() - 1000);
    const res = await request(app).post('/api/auth/refresh').send({ refresh_token: plain });
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('positive: 200 then refresh token can no longer be used', async () => {
    const { app } = buildTestApp();
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'logout@kanggo.test',
      password: 'demo1234',
    });
    const refresh = registered.body.data.refresh_token;
    const res = await request(app).post('/api/auth/logout').send({ refresh_token: refresh });
    expect(res.status).toBe(200);
    const after = await request(app).post('/api/auth/refresh').send({ refresh_token: refresh });
    expect(after.status).toBe(401);
  });

  it('negative: unknown token still returns 200 and creates no store row', async () => {
    const { app, authRepo } = buildTestApp();
    const before = authRepo.refreshTokens.size;
    const res = await request(app)
      .post('/api/auth/logout')
      .send({ refresh_token: 'unknown-token-value' });
    expect(res.status).toBe(200);
    expect(authRepo.refreshTokens.size).toBe(before);
  });

  it('negative: body without refresh_token returns 422', async () => {
    const { app } = buildTestApp();
    const res = await request(app).post('/api/auth/logout').send({});
    expect(res.status).toBe(422);
  });

  it('negative: logging out twice still returns 200 and session stays dead', async () => {
    const { app } = buildTestApp();
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'logout2@kanggo.test',
      password: 'demo1234',
    });
    const refresh = registered.body.data.refresh_token;
    await request(app).post('/api/auth/logout').send({ refresh_token: refresh });
    const second = await request(app).post('/api/auth/logout').send({ refresh_token: refresh });
    expect(second.status).toBe(200);
    const refreshAttempt = await request(app)
      .post('/api/auth/refresh')
      .send({ refresh_token: refresh });
    expect(refreshAttempt.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('positive: returns 200 with the token owner profile', async () => {
    const { app } = buildTestApp();
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'me@kanggo.test',
      password: 'demo1234',
    });
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registered.body.data.access_token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('me@kanggo.test');
  });

  it('negative: missing Authorization header returns 401', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/Authorization|wajib/i);
  });

  it('negative: JWT signed with another secret returns 401', async () => {
    const { app } = buildTestApp();
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'me2@kanggo.test',
      password: 'demo1234',
    });
    const bad = makeAccessToken({
      id: registered.body.data.user.id,
      email: 'me2@kanggo.test',
      name: 'Demo',
      secret: 'another-secret-that-is-long-enough-32',
    });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${bad}`);
    expect(res.status).toBe(401);
  });

  it('negative: expired access token returns 401', async () => {
    const { app } = buildTestApp();
    const registered = await request(app).post('/api/auth/register').send({
      name: 'Demo',
      email: 'me3@kanggo.test',
      password: 'demo1234',
    });
    const expired = makeExpiredAccessToken({
      id: registered.body.data.user.id,
      email: 'me3@kanggo.test',
      name: 'Demo',
    });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });
});
