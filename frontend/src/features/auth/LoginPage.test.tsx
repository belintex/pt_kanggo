import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { renderWithProviders } from '@/test/utils';
import { server } from '@/test/msw/server';

function renderLogin(route = '/login') {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<div>Dashboard</div>} />
    </Routes>,
    { route },
  );
}

describe('LoginPage', () => {
  it('valid submit navigates to dashboard', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'demo@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /masuk/i }));

    await waitFor(() => {
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
    });
  });

  it('invalid email shows client validation and sends no request', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'invalid-email');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /masuk/i }));

    expect(await screen.findByText('Email tidak valid')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('MSW 401 shows error banner', async () => {
    server.use(
      http.post('/api/auth/login', () =>
        HttpResponse.json(
          { success: false, error: 'Email atau password salah', code: 'INVALID_CREDENTIALS' },
          { status: 401 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'demo@test.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /masuk/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email atau password salah');
    expect(screen.getByRole('button', { name: /masuk/i })).toBeInTheDocument();
  });

  it('MSW 500 shows error and re-enables submit button', async () => {
    server.use(
      http.post('/api/auth/login', () =>
        HttpResponse.json(
          { success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' },
          { status: 500 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'demo@test.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /masuk/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/kesalahan/i);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /masuk/i })).not.toBeDisabled();
    });
  });
});
