import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { TaskFilters } from '@/features/tasks/TaskFilters';

describe('TaskFilters', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls status and debounced search callbacks', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onStatusChange = vi.fn();
    const onSearchChange = vi.fn();

    render(
      <TaskFilters
        status="all"
        search=""
        onStatusChange={onStatusChange}
        onSearchChange={onSearchChange}
      />,
    );

    await user.click(screen.getByLabelText(/status/i));
    await user.click(await screen.findByRole('option', { name: 'Berjalan' }));
    expect(onStatusChange).toHaveBeenCalledWith('in-progress');

    await user.type(screen.getByLabelText(/cari tugas/i), 'design');
    vi.advanceTimersByTime(300);

    expect(onSearchChange).toHaveBeenCalledWith('design');
  });

  it('does not call search callback when cleared before debounce', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSearchChange = vi.fn();

    render(
      <TaskFilters
        status="all"
        search=""
        onStatusChange={vi.fn()}
        onSearchChange={onSearchChange}
      />,
    );

    const input = screen.getByLabelText(/cari tugas/i);
    await user.type(input, 'abc');
    await user.clear(input);
    vi.advanceTimersByTime(300);

    expect(onSearchChange).not.toHaveBeenCalled();
  });

  it('does not call search callback on empty enter', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSearchChange = vi.fn();

    render(
      <TaskFilters
        status="all"
        search=""
        onStatusChange={vi.fn()}
        onSearchChange={onSearchChange}
      />,
    );

    const input = screen.getByLabelText(/cari tugas/i);
    await user.click(input);
    await user.keyboard('{Enter}');
    vi.advanceTimersByTime(300);

    expect(onSearchChange).not.toHaveBeenCalled();
  });

  it('does not call status callback when selecting the same status', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onStatusChange = vi.fn();

    render(
      <TaskFilters
        status="pending"
        onStatusChange={onStatusChange}
        search=""
        onSearchChange={vi.fn()}
      />,
    );

    await user.click(screen.getByLabelText(/status/i));
    await user.click(await screen.findByRole('option', { name: 'Menunggu' }));

    expect(onStatusChange).not.toHaveBeenCalled();
  });
});
