import { AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, STATUS_LABELS } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import type { PaginationMeta, Task } from '@/features/tasks/types';
import type { ApiError } from '@/lib/api-client';
import { clearTokens } from '@/lib/api-client';

type TaskListProps = {
  tasks: Task[];
  meta?: PaginationMeta;
  loading?: boolean;
  error?: ApiError | null;
  onRetry?: () => void;
  onPageChange?: (page: number) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

export function TaskList({
  tasks,
  meta,
  loading,
  error,
  onRetry,
  onPageChange,
  onEdit,
  onDelete,
}: TaskListProps) {
  const navigate = useNavigate();

  useEffect(() => {
    if (error?.status === 401) {
      clearTokens();
      navigate('/login', { replace: true });
    }
  }, [error, navigate]);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (error && error.status !== 401) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6 text-center">
        <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-300" />
        <p className="text-sm text-red-200">{error.error || 'Gagal memuat tugas'}</p>
        {onRetry ? (
          <Button type="button" variant="secondary" className="mt-4" onClick={onRetry}>
            Coba lagi
          </Button>
        ) : null}
      </div>
    );
  }

  if (!tasks.length) {
    return (
      <EmptyState
        title="Belum ada tugas"
        description="Buat tugas pertama untuk mulai mengorganisir pekerjaanmu."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur">
        <div className="divide-y divide-white/10">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate font-medium text-white">{task.title}</h3>
                  <Badge variant={task.status}>{STATUS_LABELS[task.status]}</Badge>
                </div>
                {task.description ? (
                  <p className="mt-1 line-clamp-1 text-sm text-slate-400">{task.description}</p>
                ) : null}
                {task.deadline ? (
                  <p className="mt-1 text-xs text-slate-500">Deadline: {task.deadline}</p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => onEdit(task)}>
                  Edit
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => onDelete(task)}>
                  Hapus
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {meta && meta.total_pages > 1 ? (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-400">
            Halaman {meta.page} dari {meta.total_pages} ({meta.total} tugas)
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={meta.page <= 1}
              onClick={() => onPageChange?.(meta.page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              Sebelumnya
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={meta.page >= meta.total_pages}
              onClick={() => onPageChange?.(meta.page + 1)}
            >
              Berikutnya
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
