import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  createTask,
  deleteTask,
  getStats,
  listTasks,
  updateTask,
  updateTaskStatus,
} from '@/features/tasks/api';
import type {
  CreateTaskPayload,
  ListQuery,
  Task,
  TaskStatus,
  UpdateTaskPayload,
} from '@/features/tasks/types';
import type { ApiError } from '@/lib/api-client';

export const taskKeys = {
  all: ['tasks'] as const,
  list: (query: ListQuery) => [...taskKeys.all, 'list', query] as const,
  stats: () => [...taskKeys.all, 'stats'] as const,
};

export function useTasks(query: ListQuery) {
  return useQuery({
    queryKey: taskKeys.list(query),
    queryFn: () => listTasks(query),
    throwOnError: false,
    meta: {
      apiError: true,
    },
  });
}

export function useTaskStats() {
  return useQuery({
    queryKey: taskKeys.stats(),
    queryFn: getStats,
  });
}

export function useTaskMutations(query: ListQuery) {
  const queryClient = useQueryClient();
  const listKey = taskKeys.list(query);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: taskKeys.all }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateTaskPayload) => createTask(payload),
    onSuccess: async () => {
      await invalidate();
      toast.success('Tugas berhasil dibuat');
    },
    onError: (error: ApiError) => {
      toast.error(error.error || 'Gagal membuat tugas');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTaskPayload }) =>
      updateTask(id, payload),
    onSuccess: async () => {
      await invalidate();
      toast.success('Tugas diperbarui');
    },
    onError: (error: ApiError) => {
      toast.error(error.error || 'Gagal memperbarui tugas');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Tugas dihapus');
    },
    onError: (error: ApiError) => {
      toast.error(error.error || 'Gagal menghapus tugas');
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      updateTaskStatus(id, { status }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<{ data: Task[]; meta: unknown }>(listKey);

      if (previous) {
        queryClient.setQueryData(listKey, {
          ...previous,
          data: previous.data.map((task) => (task.id === id ? { ...task, status } : task)),
        });
      }

      return { previous };
    },
    onError: (error: ApiError, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
      toast.error(error.error || 'Gagal mengubah status');
    },
    onSettled: async () => {
      await invalidate();
    },
  });

  return {
    createMutation,
    updateMutation,
    deleteMutation,
    updateStatusMutation,
  };
}
