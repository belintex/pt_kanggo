import { LayoutGrid, List, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { StatsCards } from '@/features/tasks/StatsCards';
import { TaskBoard } from '@/features/tasks/TaskBoard';
import { TaskFilters, type StatusFilter } from '@/features/tasks/TaskFilters';
import { TaskFormDialog } from '@/features/tasks/TaskFormDialog';
import { TaskList } from '@/features/tasks/TaskList';
import {
  flattenInfiniteTasks,
  lastPageMeta,
  useInfiniteTasks,
  useTaskMutations,
  useTaskStats,
} from '@/features/tasks/hooks';
import type { Task } from '@/features/tasks/types';
import { parseApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

type ViewMode = 'list' | 'board';

export function TasksPage() {
  const [view, setView] = useState<ViewMode>('list');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const listFilters = useMemo(
    () => ({
      search: search || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [search, statusFilter],
  );

  const {
    data,
    isLoading,
    error,
    refetch,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isFetching,
  } = useInfiniteTasks(listFilters);

  const { data: stats, isLoading: statsLoading } = useTaskStats();
  const { createMutation, updateMutation, deleteMutation, updateStatusMutation } =
    useTaskMutations();

  const tasks = flattenInfiniteTasks(data);
  const meta = lastPageMeta(data);
  const apiError = error ? parseApiError(error) : null;

  const handleCreateOrUpdate = async (payload: Parameters<typeof createMutation.mutateAsync>[0]) => {
    if (editingTask) {
      await updateMutation.mutateAsync({ id: editingTask.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const openCreate = () => {
    setEditingTask(null);
    setDialogOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="mx-auto max-w-7xl space-y-6 p-4 md:p-8"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-fg md:text-3xl">
            Tugas Saya
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            Kelola semua tugas dalam satu tempat
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-border bg-surface-muted p-1 dark:border-indigo-400/20 dark:bg-slate-800/60">
            <button
              type="button"
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm',
                view === 'list'
                  ? 'bg-brand-600 text-white'
                  : 'text-fg-muted dark:text-slate-300',
              )}
              onClick={() => setView('list')}
            >
              <List className="h-4 w-4" />
              List
            </button>
            <button
              type="button"
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm',
                view === 'board'
                  ? 'bg-brand-600 text-white'
                  : 'text-fg-muted dark:text-slate-300',
              )}
              onClick={() => setView('board')}
            >
              <LayoutGrid className="h-4 w-4" />
              Board
            </button>
          </div>
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tugas Baru
          </Button>
        </div>
      </div>

      <StatsCards stats={stats} loading={statsLoading} />

      <div className="rounded-2xl border border-border bg-surface p-4 backdrop-blur md:p-6 dark:border-indigo-400/20 dark:bg-slate-900/50">
        <TaskFilters
          status={statusFilter}
          search={search}
          onStatusChange={setStatusFilter}
          onSearchChange={setSearch}
        />
      </div>

      {view === 'list' ? (
        <TaskList
          tasks={tasks}
          meta={meta}
          loading={isLoading || (isFetching && !isFetchingNextPage && tasks.length === 0)}
          fetchingMore={isFetchingNextPage}
          hasNextPage={hasNextPage}
          error={apiError}
          onRetry={() => void refetch()}
          onLoadMore={() => {
            void fetchNextPage();
          }}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
      ) : (
        <TaskBoard
          search={search || undefined}
          statusFilter={statusFilter}
          onStatusChange={(taskId, status) =>
            updateStatusMutation.mutate({ id: taskId, status })
          }
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
      )}

      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editingTask}
        onSubmit={handleCreateOrUpdate}
      />

      <Dialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus tugas?</DialogTitle>
            <DialogDescription>
              Tugas &quot;{deleteTarget?.title}&quot; akan dihapus permanen.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => void confirmDelete()}
            >
              Hapus
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
