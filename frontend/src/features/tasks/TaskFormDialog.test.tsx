import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { TaskFormDialog } from '@/features/tasks/TaskFormDialog';
import { renderWithProviders } from '@/test/utils';
import { server } from '@/test/msw/server';

describe('TaskFormDialog', () => {
  it('fills form and submits with correct payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderWithProviders(
      <TaskFormDialog open onOpenChange={() => undefined} onSubmit={onSubmit} />,
    );

    await user.type(screen.getByLabelText(/judul/i), 'Tugas penting');
    await user.type(screen.getByLabelText(/deskripsi/i), 'Detail tugas');
    await user.type(screen.getByLabelText(/deadline/i), '2026-12-31');
    await user.click(screen.getByRole('button', { name: /buat tugas/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Tugas penting',
        description: 'Detail tugas',
        status: 'pending',
        deadline: '2026-12-31',
      });
    });
  });

  it('blocks submit when title is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    renderWithProviders(
      <TaskFormDialog open onOpenChange={() => undefined} onSubmit={onSubmit} />,
    );

    await user.click(screen.getByRole('button', { name: /buat tugas/i }));

    expect(await screen.findByText('Judul wajib diisi')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('blocks submit when title exceeds 255 characters', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    renderWithProviders(
      <TaskFormDialog open onOpenChange={() => undefined} onSubmit={onSubmit} />,
    );

    await user.type(screen.getByLabelText(/judul/i), 'a'.repeat(256));
    await user.click(screen.getByRole('button', { name: /buat tugas/i }));

    expect(await screen.findByText('Judul maksimal 255 karakter')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps dialog open and shows server field error on 422', async () => {
    server.use(
      http.post('/api/tasks', () =>
        HttpResponse.json(
          {
            success: false,
            error: 'Validasi gagal',
            code: 'VALIDATION_ERROR',
            details: {
              issues: [{ field: 'title', message: 'Judul sudah digunakan' }],
            },
          },
          { status: 422 },
        ),
      ),
    );

    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue({
      success: false as const,
      error: 'Validasi gagal',
      code: 'VALIDATION_ERROR',
      status: 422,
      details: {
        issues: [{ field: 'title', message: 'Judul sudah digunakan' }],
      },
    });

    renderWithProviders(
      <TaskFormDialog open onOpenChange={() => undefined} onSubmit={onSubmit} />,
    );

    await user.type(screen.getByLabelText(/judul/i), 'Duplikat');
    await user.click(screen.getByRole('button', { name: /buat tugas/i }));

    expect(await screen.findByText('Judul sudah digunakan')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /buat tugas/i })).toBeInTheDocument();
  });
});
