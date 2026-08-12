import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import { TaskList } from '@/features/tasks/TaskList';
import { useTasks } from '@/features/tasks/hooks';
import { renderWithProviders } from '@/test/utils';
import { server } from '@/test/msw/server';
import { mockTasks } from '@/test/msw/handlers';
import { setAccessToken, setRefreshToken } from '@/lib/api-client';
import { parseApiError } from '@/lib/api-client';

function TaskListContainer() {
  const { data, isLoading, isError, error, refetch } = useTasks({ page: 1, limit: 10 });

  return (
    <TaskList
      tasks={data?.data ?? []}
      meta={data?.meta}
      loading={isLoading && !isError}
      error={error ? parseApiError(error) : null}
      onRetry={() => void refetch()}
      onEdit={() => undefined}
      onDelete={() => undefined}
    />
  );
}

function renderTaskList(route = '/') {
  setAccessToken('access-token');
  setRefreshToken('refresh-token');

  return renderWithProviders(
    <Routes>
      <Route path="/" element={<TaskListContainer />} />
      <Route path="/login" element={<div>Login Page</div>} />
    </Routes>,
    { route },
  );
}

describe('TaskList', () => {
  it('shows tasks and pagination meta from MSW', async () => {
    server.use(
      http.get('/api/tasks', () =>
        HttpResponse.json({
          success: true,
          data: mockTasks,
          meta: { page: 1, limit: 10, total: 20, total_pages: 2 },
        }),
      ),
    );

    renderTaskList();

    expect(await screen.findByText('Review desain UI')).toBeInTheDocument();
    expect(screen.getByText('Implementasi API')).toBeInTheDocument();
    expect(screen.getByText(/halaman 1 dari 2/i)).toBeInTheDocument();
  });

  it('shows error state with retry on 500', async () => {
    server.use(
      http.get('/api/tasks', () =>
        HttpResponse.json(
          { success: false, error: 'Server error', code: 'INTERNAL_ERROR' },
          { status: 500 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderTaskList();

    expect(await screen.findByText(/server error/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /coba lagi/i })).toBeInTheDocument();

    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: /coba lagi/i }));

    expect(await screen.findByText('Review desain UI')).toBeInTheDocument();
  });

  it('shows empty state when no tasks returned', async () => {
    server.use(
      http.get('/api/tasks', () =>
        HttpResponse.json({
          success: true,
          data: [],
          meta: { page: 1, limit: 10, total: 0, total_pages: 0 },
        }),
      ),
    );

    renderTaskList();

    expect(await screen.findByText('Belum ada tugas')).toBeInTheDocument();
  });

  it('clears session and redirects to login on 401', async () => {
    localStorage.setItem('tm_refresh_token', 'invalid');

    server.use(
      http.get('/api/tasks', () =>
        HttpResponse.json(
          { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' },
          { status: 401 },
        ),
      ),
      http.post('/api/auth/refresh', () =>
        HttpResponse.json(
          { success: false, error: 'Invalid refresh', code: 'INVALID_REFRESH_TOKEN' },
          { status: 401 },
        ),
      ),
    );

    renderTaskList();

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });
    expect(localStorage.getItem('tm_refresh_token')).toBeNull();
  });
});
