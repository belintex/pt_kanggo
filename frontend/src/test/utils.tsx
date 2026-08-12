import { QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { TasksPage } from '@/features/tasks/TasksPage';
import type { User } from '@/features/auth/types';
import { createQueryClient } from '@/lib/query-client';
import { setAccessToken, setRefreshToken } from '@/lib/api-client';

type RenderWithProvidersOptions = {
  route?: string;
  user?: User | null;
  authState?: 'authenticated' | 'unauthenticated';
} & Omit<RenderOptions, 'wrapper'>;

const defaultUser: User = {
  id: 'user-1',
  name: 'Demo User',
  email: 'demo@test.com',
  created_at: '2026-01-01T00:00:00.000Z',
};

export function renderWithProviders(
  ui: ReactElement,
  { route = '/', user, authState, ...options }: RenderWithProvidersOptions = {},
) {
  if (authState === 'authenticated' || user) {
    setAccessToken('access-token');
    setRefreshToken('refresh-token');
  }

  const queryClient = createQueryClient();

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>
          <AuthProvider>{children}</AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...options });
}

export function renderProtectedApp(route = '/') {
  return renderWithProviders(
    <Routes>
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<TasksPage />} />
      </Route>
      <Route path="/login" element={<div>Login Page</div>} />
    </Routes>,
    { route, authState: 'authenticated', user: defaultUser },
  );
}

export { defaultUser };
