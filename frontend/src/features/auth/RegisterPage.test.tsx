import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { Route, Routes } from 'react-router-dom';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { renderWithProviders } from '@/test/utils';
import { server } from '@/test/msw/server';

function renderRegister(route = '/register') {
  return renderWithProviders(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<div>Dashboard</div>} />
    </Routes>,
    { route },
  );
}

describe('RegisterPage', () => {
  it('successful registration navigates to app', async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.type(screen.getByLabelText(/^nama$/i), 'New User');
    await user.type(screen.getByLabelText(/^email$/i), 'new@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.type(screen.getByLabelText(/konfirmasi password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /daftar/i }));

    await waitFor(() => {
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
    });
  });

  it('password mismatch shows confirm field error', async () => {
    const user = userEvent.setup();
    renderRegister();

    await user.type(screen.getByLabelText(/^nama$/i), 'New User');
    await user.type(screen.getByLabelText(/^email$/i), 'new@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.type(screen.getByLabelText(/konfirmasi password/i), 'different');
    await user.click(screen.getByRole('button', { name: /daftar/i }));

    expect(await screen.findByText('Konfirmasi password tidak cocok')).toBeInTheDocument();
  });

  it('MSW 422 maps validation error to email field', async () => {
    server.use(
      http.post('/api/auth/register', () =>
        HttpResponse.json(
          {
            success: false,
            error: 'Validasi gagal',
            code: 'VALIDATION_ERROR',
            details: {
              issues: [{ field: 'email', message: 'Format email tidak valid' }],
            },
          },
          { status: 422 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderRegister();

    await user.type(screen.getByLabelText(/^nama$/i), 'New User');
    await user.type(screen.getByLabelText(/^email$/i), 'invalid@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.type(screen.getByLabelText(/konfirmasi password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /daftar/i }));

    expect(await screen.findByText('Format email tidak valid')).toBeInTheDocument();
  });

  it('MSW 409 maps conflict to email field', async () => {
    server.use(
      http.post('/api/auth/register', () =>
        HttpResponse.json(
          {
            success: false,
            error: 'Email sudah terdaftar',
            code: 'EMAIL_ALREADY_REGISTERED',
          },
          { status: 409 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderRegister();

    await user.type(screen.getByLabelText(/^nama$/i), 'New User');
    await user.type(screen.getByLabelText(/^email$/i), 'existing@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.type(screen.getByLabelText(/konfirmasi password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /daftar/i }));

    expect(await screen.findByText('Email sudah terdaftar')).toBeInTheDocument();
  });
});
