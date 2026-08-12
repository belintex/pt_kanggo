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
import { useTaskMutations, useTasks, useTaskStats } from '@/features/tasks/hooks';
import type { ListQuery, Task } from '@/features/tasks/types';
import { parseApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

type ViewMode = 'list' | 'board';

export function TasksPage() {
  const [view, setView] = useState<ViewMode>('list');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const query: ListQuery = useMemo(
    () => ({
      page,
      limit: view === 'board' ? 100 : 10,
      search: search || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [page, search, statusFilter, view],
  );

  const { data, isLoading, error, refetch, isFetching } = useTasks(query);
  const { data: stats, isLoading: statsLoading } = useTaskStats();
  const { createMutation, updateMutation, deleteMutation, updateStatusMutation } =
    useTaskMutations(query);

  const tasks = data?.data ?? [];
  const meta = data?.meta;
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
          <h1 className="text-2xl font-bold text-white md:text-3xl">Tugas Saya</h1>
          <p className="mt-1 text-sm text-slate-400">Kelola semua tugas dalam satu tempat</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-white/5 p-1">
            <button
              type="button"
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm',
                view === 'list' ? 'bg-brand-600 text-white' : 'text-slate-300',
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
                view === 'board' ? 'bg-brand-600 text-white' : 'text-slate-300',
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

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur md:p-6">
        <TaskFilters
          status={statusFilter}
          search={search}
          onStatusChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </div>

      {view === 'list' ? (
        <TaskList
          tasks={tasks}
          meta={meta}
          loading={isLoading || isFetching}
          error={apiError}
          onRetry={() => void refetch()}
          onPageChange={setPage}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
      ) : (
        <TaskBoard
          tasks={tasks}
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
