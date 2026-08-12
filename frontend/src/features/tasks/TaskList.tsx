import { AlertCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, STATUS_LABELS } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { TaskListRowSkeleton } from '@/features/tasks/TaskSkeletons';
import { useLoadMoreOnScroll } from '@/features/tasks/useLoadMoreOnScroll';
import type { PaginationMeta, Task } from '@/features/tasks/types';
import type { ApiError } from '@/lib/api-client';
import { clearTokens } from '@/lib/api-client';

type TaskListProps = {
  tasks: Task[];
  meta?: PaginationMeta;
  loading?: boolean;
  fetchingMore?: boolean;
  hasNextPage?: boolean;
  error?: ApiError | null;
  onRetry?: () => void;
  onLoadMore?: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

export function TaskList({
  tasks,
  meta,
  loading,
  fetchingMore,
  hasNextPage,
  error,
  onRetry,
  onLoadMore,
  onEdit,
  onDelete,
}: TaskListProps) {
  const navigate = useNavigate();
  const sentinelRef = useRef<HTMLDivElement>(null);

  useLoadMoreOnScroll({
    sentinelRef,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage: Boolean(fetchingMore),
    fetchNextPage: () => onLoadMore?.(),
    enabled: Boolean(onLoadMore) && !loading && !error,
  });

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
        <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-500 dark:text-red-300" />
        <p className="text-sm text-red-700 dark:text-red-200">
          {error.error || 'Gagal memuat tugas'}
        </p>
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
      <div className="overflow-hidden rounded-2xl border border-border bg-surface backdrop-blur dark:border-indigo-400/20 dark:bg-slate-900/50">
        <div className="divide-y divide-border dark:divide-indigo-400/10">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate font-medium text-fg">{task.title}</h3>
                  <Badge variant={task.status}>{STATUS_LABELS[task.status]}</Badge>
                </div>
                {task.description ? (
                  <p className="mt-1 line-clamp-1 text-sm text-fg-muted">
                    {task.description}
                  </p>
                ) : null}
                {task.deadline ? (
                  <p className="mt-1 text-xs text-fg-muted">
                    Deadline: {task.deadline}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="info" size="sm" onClick={() => onEdit(task)}>
                  Edit
                </Button>
                <Button type="button" variant="dangerSoft" size="sm" onClick={() => onDelete(task)}>
                  Hapus
                </Button>
              </div>
            </div>
          ))}

          {fetchingMore ? (
            <>
              <TaskListRowSkeleton />
              <TaskListRowSkeleton />
            </>
          ) : null}
        </div>
      </div>

      <div ref={sentinelRef} className="h-1 w-full" aria-hidden />

      {meta ? (
        <p className="text-sm text-fg-muted">
          Menampilkan {tasks.length} dari {meta.total} tugas
        </p>
      ) : null}
    </div>
  );
}
