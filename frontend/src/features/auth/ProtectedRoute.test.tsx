import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { renderWithProviders } from '@/test/utils';
import { server } from '@/test/msw/server';
import { setAccessToken, setRefreshToken } from '@/lib/api-client';

function renderProtected(initialRoute = '/') {
  return renderWithProviders(
    <Routes>
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<div>Protected Content</div>} />
      </Route>
      <Route path="/login" element={<div>Login Page</div>} />
    </Routes>,
    { route: initialRoute },
  );
}

describe('ProtectedRoute', () => {
  it('renders children when session is active', async () => {
    setAccessToken('access-token');
    setRefreshToken('valid-refresh');

    renderProtected();

    expect(await screen.findByText('Protected Content')).toBeInTheDocument();
  });

  it('redirects to login when no token', async () => {
    renderProtected();

    expect(await screen.findByText('Login Page')).toBeInTheDocument();
  });

  it('redirects to login and clears storage when refresh fails on boot', async () => {
    localStorage.setItem('tm_refresh_token', 'invalid-refresh');

    renderProtected();

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });
    expect(localStorage.getItem('tm_refresh_token')).toBeNull();
  });

  it('redirects to login when /me returns 401 after refresh', async () => {
    localStorage.setItem('tm_refresh_token', 'valid-refresh');

    server.use(
      http.get('/api/auth/me', () =>
        HttpResponse.json(
          { success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' },
          { status: 401 },
        ),
      ),
    );

    renderProtected();

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });
  });
});
