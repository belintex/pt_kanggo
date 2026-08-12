import { http, HttpResponse } from 'msw';

const mockUser = {
  id: 'user-1',
  name: 'Demo User',
  email: 'demo@test.com',
  created_at: '2026-01-01T00:00:00.000Z',
};

const mockTasks = [
  {
    id: 'task-1',
    title: 'Review desain UI',
    description: 'Periksa mockup halaman dashboard',
    status: 'pending' as const,
    deadline: '2026-08-15',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'task-2',
    title: 'Implementasi API',
    description: 'Integrasi endpoint tasks',
    status: 'in-progress' as const,
    deadline: null,
    created_at: '2026-01-02T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z',
  },
];

export const handlers = [
  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };
    if (body.email === 'demo@test.com' && body.password === 'password123') {
      return HttpResponse.json({
        success: true,
        data: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          token_type: 'Bearer',
          expires_in: 900,
          refresh_expires_in: 604800,
          user: mockUser,
        },
      });
    }
    return HttpResponse.json(
      {
        success: false,
        error: 'Email atau password salah',
        code: 'INVALID_CREDENTIALS',
      },
      { status: 401 },
    );
  }),

  http.post('/api/auth/register', async ({ request }) => {
    const body = (await request.json()) as { name: string; email: string; password: string };
    return HttpResponse.json(
      {
        success: true,
        data: {
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          token_type: 'Bearer',
          expires_in: 900,
          refresh_expires_in: 604800,
          user: { ...mockUser, name: body.name, email: body.email },
        },
      },
      { status: 201 },
    );
  }),

  http.post('/api/auth/refresh', async ({ request }) => {
    const body = (await request.json()) as { refresh_token: string };
    if (body.refresh_token === 'refresh-token' || body.refresh_token === 'valid-refresh') {
      return HttpResponse.json({
        success: true,
        data: {
          access_token: 'access-token',
          refresh_token: 'refresh-token-new',
          token_type: 'Bearer',
          expires_in: 900,
          refresh_expires_in: 604800,
        },
      });
    }
    return HttpResponse.json(
      {
        success: false,
        error: 'Refresh token tidak valid',
        code: 'INVALID_REFRESH_TOKEN',
      },
      { status: 401 },
    );
  }),

  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ success: true, data: null });
  }),

  http.get('/api/auth/me', ({ request }) => {
    const auth = request.headers.get('Authorization');
    if (auth === 'Bearer access-token') {
      return HttpResponse.json({ success: true, data: mockUser });
    }
    return HttpResponse.json(
      {
        success: false,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED',
      },
      { status: 401 },
    );
  }),

  http.get('/api/tasks', ({ request }) => {
    const auth = request.headers.get('Authorization');
    if (!auth) {
      return HttpResponse.json(
        { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' },
        { status: 401 },
      );
    }

    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
    const limit = Math.max(1, Number(url.searchParams.get('limit') ?? '10') || 10);
    const status = url.searchParams.get('status');
    const search = url.searchParams.get('search')?.toLowerCase();

    let filtered = [...mockTasks];
    if (status) {
      filtered = filtered.filter((task) => task.status === status);
    }
    if (search) {
      filtered = filtered.filter(
        (task) =>
          task.title.toLowerCase().includes(search) ||
          (task.description?.toLowerCase().includes(search) ?? false),
      );
    }

    const total = filtered.length;
    const total_pages = total === 0 ? 0 : Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const data = filtered.slice(start, start + limit);

    return HttpResponse.json({
      success: true,
      data,
      meta: {
        page,
        limit,
        total,
        total_pages,
      },
    });
  }),

  http.get('/api/tasks/stats', () => {
    return HttpResponse.json({
      success: true,
      data: {
        total: 2,
        pending: 1,
        'in-progress': 1,
        done: 0,
      },
    });
  }),

  http.post('/api/tasks', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        success: true,
        data: {
          id: 'task-new',
          title: body.title,
          description: body.description ?? null,
          status: body.status ?? 'pending',
          deadline: body.deadline ?? null,
          created_at: '2026-01-03T00:00:00.000Z',
          updated_at: '2026-01-03T00:00:00.000Z',
        },
      },
      { status: 201 },
    );
  }),

  http.put('/api/tasks/:id', async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      success: true,
      data: {
        id: params.id,
        title: body.title,
        description: body.description ?? null,
        status: body.status ?? 'pending',
        deadline: body.deadline ?? null,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-03T00:00:00.000Z',
      },
    });
  }),

  http.patch('/api/tasks/:id/status', async ({ request, params }) => {
    const body = (await request.json()) as { status: string };
    return HttpResponse.json({
      success: true,
      data: {
        id: params.id,
        title: 'Updated',
        description: null,
        status: body.status,
        deadline: null,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-03T00:00:00.000Z',
      },
    });
  }),

  http.delete('/api/tasks/:id', () => {
    return HttpResponse.json({ success: true, data: null });
  }),
];

export { mockUser, mockTasks };
