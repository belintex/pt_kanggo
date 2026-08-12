import request from 'supertest';
import { randomUUID } from 'crypto';
import { describe, expect, it } from 'vitest';
import { TASK_STATUS } from '../../src/shared/constant/strings';
import { TOKEN_TYPE } from '../../src/shared/constant/strings';
import { makeAccessToken } from '../helpers/auth';
import { buildTestApp } from '../helpers/app';

async function register(app: Express.Application, email: string) {
  const res = await request(app).post('/api/auth/register').send({
    name: 'User',
    email,
    password: 'demo1234',
  });
  return {
    token: res.body.data.access_token as string,
    userId: res.body.data.user.id as string,
  };
}

describe('GET /api/tasks', () => {
  it('positive: lists only caller tasks with meta, status filter, search, and page 2', async () => {
    const { app, taskRepo } = buildTestApp();
    const a = await register(app, 'owner@kanggo.test');
    const b = await register(app, 'other@kanggo.test');

    for (let i = 0; i < 12; i++) {
      taskRepo.seed({
        userId: a.userId,
        title: i % 2 === 0 ? `Alpha task ${i}` : `Beta task ${i}`,
        status: i < 4 ? TASK_STATUS.DONE : TASK_STATUS.PENDING,
      });
    }
    taskRepo.seed({ userId: b.userId, title: 'Other person task' });

    const all = await request(app)
      .get('/api/tasks?page=1&limit=5')
      .set('Authorization', `Bearer ${a.token}`);
    expect(all.status).toBe(200);
    expect(all.body.data.every((t: { title: string }) => t.title !== 'Other person task')).toBe(
      true,
    );
    expect(all.body.meta.total).toBe(12);
    expect(all.body.meta.total_pages).toBe(3);

    const done = await request(app)
      .get('/api/tasks?status=done')
      .set('Authorization', `Bearer ${a.token}`);
    expect(done.body.data.every((t: { status: string }) => t.status === 'done')).toBe(true);

    const search = await request(app)
      .get('/api/tasks?search=alpha')
      .set('Authorization', `Bearer ${a.token}`);
    expect(search.body.data.every((t: { title: string }) => /alpha/i.test(t.title))).toBe(true);

    const page2 = await request(app)
      .get('/api/tasks?page=2&limit=5')
      .set('Authorization', `Bearer ${a.token}`);
    expect(page2.body.data).toHaveLength(5);
    expect(page2.body.meta.page).toBe(2);
  });

  it('negative: status=archived returns 422', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'list1@kanggo.test');
    const res = await request(app)
      .get('/api/tasks?status=archived')
      .set('Authorization', `Bearer ${a.token}`);
    expect(res.status).toBe(422);
  });

  it('negative: limit=500 returns 422', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'list2@kanggo.test');
    const res = await request(app)
      .get('/api/tasks?limit=500')
      .set('Authorization', `Bearer ${a.token}`);
    expect(res.status).toBe(422);
  });

  it('negative: missing token returns 401', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/tasks', () => {
  it('positive: creates with default pending, stores deadline, ignores client user_id', async () => {
    const { app, taskRepo } = buildTestApp();
    const a = await register(app, 'create@kanggo.test');
    const foreign = randomUUID();
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({
        title: 'New task',
        deadline: '2026-12-31',
        user_id: foreign,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.deadline).toBe('2026-12-31');
    const stored = [...taskRepo.tasks.values()].find((t) => t.id === res.body.data.id);
    expect(stored?.userId).toBe(a.userId);
    expect(stored?.userId).not.toBe(foreign);
  });

  it('negative: empty/whitespace title returns 422 on title', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'create1@kanggo.test');
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: '   ' });
    expect(res.status).toBe(422);
    expect(res.body.details.issues.some((i: { field: string }) => i.field === 'title')).toBe(true);
  });

  it('negative: title longer than 255 returns 422', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'create2@kanggo.test');
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'x'.repeat(256) });
    expect(res.status).toBe(422);
  });

  it('negative: deadline 31-12-2026 returns 422 on deadline', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'create3@kanggo.test');
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Bad date', deadline: '31-12-2026' });
    expect(res.status).toBe(422);
    expect(res.body.details.issues.some((i: { field: string }) => i.field === 'deadline')).toBe(
      true,
    );
  });
});

describe('PUT /api/tasks/:id', () => {
  it('positive: returns 200 with changed fields and newer updated_at', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'put@kanggo.test');
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Old' });
    await new Promise((r) => setTimeout(r, 5));
    const res = await request(app)
      .put(`/api/tasks/${created.body.data.id}`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'New', status: 'done' });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('New');
    expect(res.body.data.updated_at >= created.body.data.updated_at).toBe(true);
  });

  it('negative: other user id returns 404 not 403', async () => {
    const { app, taskRepo } = buildTestApp();
    const a = await register(app, 'put1@kanggo.test');
    const b = await register(app, 'put2@kanggo.test');
    const foreign = taskRepo.seed({ userId: b.userId, title: 'Secret' });
    const res = await request(app)
      .put(`/api/tasks/${foreign.id}`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Hacked' });
    expect(res.status).toBe(404);
  });

  it('negative: unknown id returns 404', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'put3@kanggo.test');
    const res = await request(app)
      .put(`/api/tasks/${randomUUID()}`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Nope' });
    expect(res.status).toBe(404);
  });

  it('negative: invalid status returns 422', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'put4@kanggo.test');
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'X' });
    const res = await request(app)
      .put(`/api/tasks/${created.body.data.id}`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ status: 'archived' });
    expect(res.status).toBe(422);
  });
});

describe('PATCH /api/tasks/:id/status', () => {
  it('positive: pending → in-progress → done all succeed', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'patch@kanggo.test');
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Flow' });
    const mid = await request(app)
      .patch(`/api/tasks/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ status: 'in-progress' });
    expect(mid.status).toBe(200);
    expect(mid.body.data.status).toBe('in-progress');
    const done = await request(app)
      .patch(`/api/tasks/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ status: 'done' });
    expect(done.status).toBe(200);
    expect(done.body.data.status).toBe('done');
  });

  it('negative: status outside enum returns 422', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'patch1@kanggo.test');
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Flow' });
    const res = await request(app)
      .patch(`/api/tasks/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ status: 'archived' });
    expect(res.status).toBe(422);
  });

  it('negative: other user task returns 404', async () => {
    const { app, taskRepo } = buildTestApp();
    const a = await register(app, 'patch2@kanggo.test');
    const b = await register(app, 'patch3@kanggo.test');
    const foreign = taskRepo.seed({ userId: b.userId, title: 'Secret' });
    const res = await request(app)
      .patch(`/api/tasks/${foreign.id}/status`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ status: 'done' });
    expect(res.status).toBe(404);
  });

  it('negative: soft-deleted task returns 404', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'patch4@kanggo.test');
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Gone' });
    await request(app)
      .delete(`/api/tasks/${created.body.data.id}`)
      .set('Authorization', `Bearer ${a.token}`);
    const res = await request(app)
      .patch(`/api/tasks/${created.body.data.id}/status`)
      .set('Authorization', `Bearer ${a.token}`)
      .send({ status: 'done' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/tasks/:id', () => {
  it('positive: 200 then list no longer includes it', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'del@kanggo.test');
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Delete me' });
    const res = await request(app)
      .delete(`/api/tasks/${created.body.data.id}`)
      .set('Authorization', `Bearer ${a.token}`);
    expect(res.status).toBe(200);
    const list = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`);
    expect(list.body.data.find((t: { id: string }) => t.id === created.body.data.id)).toBeUndefined();
  });

  it('negative: deleting the same id twice returns 404 on the second attempt', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'del1@kanggo.test');
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${a.token}`)
      .send({ title: 'Twice' });
    await request(app)
      .delete(`/api/tasks/${created.body.data.id}`)
      .set('Authorization', `Bearer ${a.token}`);
    const second = await request(app)
      .delete(`/api/tasks/${created.body.data.id}`)
      .set('Authorization', `Bearer ${a.token}`);
    expect(second.status).toBe(404);
  });

  it('negative: other user task returns 404', async () => {
    const { app, taskRepo } = buildTestApp();
    const a = await register(app, 'del2@kanggo.test');
    const b = await register(app, 'del3@kanggo.test');
    const foreign = taskRepo.seed({ userId: b.userId, title: 'Secret' });
    const res = await request(app)
      .delete(`/api/tasks/${foreign.id}`)
      .set('Authorization', `Bearer ${a.token}`);
    expect(res.status).toBe(404);
  });

  it('negative: non-UUID id returns 422', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'del4@kanggo.test');
    const res = await request(app)
      .delete('/api/tasks/not-a-uuid')
      .set('Authorization', `Bearer ${a.token}`);
    expect(res.status).toBe(422);
  });
});

describe('GET /api/tasks/stats', () => {
  it('positive: counts per status match seeded fake data', async () => {
    const { app, taskRepo } = buildTestApp();
    const a = await register(app, 'stats@kanggo.test');
    taskRepo.seed({ userId: a.userId, title: 'p1', status: TASK_STATUS.PENDING });
    taskRepo.seed({ userId: a.userId, title: 'p2', status: TASK_STATUS.PENDING });
    taskRepo.seed({ userId: a.userId, title: 'i1', status: TASK_STATUS.IN_PROGRESS });
    taskRepo.seed({ userId: a.userId, title: 'd1', status: TASK_STATUS.DONE });
    const res = await request(app)
      .get('/api/tasks/stats')
      .set('Authorization', `Bearer ${a.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      pending: 2,
      'in-progress': 1,
      done: 1,
      total: 4,
    });
  });

  it('negative: missing token returns 401', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/tasks/stats');
    expect(res.status).toBe(401);
  });

  it('negative: refresh token used as bearer returns 401', async () => {
    const { app } = buildTestApp();
    const a = await register(app, 'stats1@kanggo.test');
    const refreshAsBearer = makeAccessToken({
      id: a.userId,
      email: 'stats1@kanggo.test',
      name: 'User',
      typ: TOKEN_TYPE.REFRESH,
    });
    const res = await request(app)
      .get('/api/tasks/stats')
      .set('Authorization', `Bearer ${refreshAsBearer}`);
    expect(res.status).toBe(401);
  });

  it('negative: Basic auth scheme returns 401', async () => {
    const { app } = buildTestApp();
    const res = await request(app)
      .get('/api/tasks/stats')
      .set('Authorization', 'Basic dXNlcjpwYXNz');
    expect(res.status).toBe(401);
  });
});
