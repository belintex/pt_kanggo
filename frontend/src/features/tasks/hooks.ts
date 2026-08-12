import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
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
  PaginationMeta,
  Task,
  TaskStatus,
  UpdateTaskPayload,
} from '@/features/tasks/types';
import type { ApiError } from '@/lib/api-client';

export const PAGE_SIZE = 10;

export type TaskListFilters = {
  search?: string;
  status?: TaskStatus | '';
  limit?: number;
};

export type TasksPageResult = {
  data: Task[];
  meta: PaginationMeta;
};

export const taskKeys = {
  all: ['tasks'] as const,
  list: (query: ListQuery) => [...taskKeys.all, 'list', query] as const,
  infinite: (filters: TaskListFilters) => [...taskKeys.all, 'infinite', filters] as const,
  infiniteByStatus: (status: TaskStatus, filters: Omit<TaskListFilters, 'status'>) =>
    [...taskKeys.all, 'infinite', status, filters] as const,
  stats: () => [...taskKeys.all, 'stats'] as const,
};

function getNextPageParam(lastPage: TasksPageResult) {
  const { page, total_pages } = lastPage.meta;
  if (total_pages === 0 || page >= total_pages) return undefined;
  return page + 1;
}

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

export function useInfiniteTasks(filters: TaskListFilters = {}) {
  const limit = filters.limit ?? PAGE_SIZE;

  return useInfiniteQuery({
    queryKey: taskKeys.infinite({
      search: filters.search,
      status: filters.status,
      limit,
    }),
    queryFn: ({ pageParam }) =>
      listTasks({
        page: pageParam,
        limit,
        search: filters.search || undefined,
        status: filters.status || undefined,
      }),
    initialPageParam: 1,
    getNextPageParam,
    throwOnError: false,
    meta: {
      apiError: true,
    },
  });
}

export function useInfiniteTasksByStatus(
  status: TaskStatus,
  filters: Omit<TaskListFilters, 'status'> = {},
  enabled = true,
) {
  const limit = filters.limit ?? PAGE_SIZE;

  return useInfiniteQuery({
    queryKey: taskKeys.infiniteByStatus(status, {
      search: filters.search,
      limit,
    }),
    queryFn: ({ pageParam }) =>
      listTasks({
        page: pageParam,
        limit,
        search: filters.search || undefined,
        status,
      }),
    initialPageParam: 1,
    getNextPageParam,
    enabled,
    throwOnError: false,
    meta: {
      apiError: true,
    },
  });
}

export function flattenInfiniteTasks(data: InfiniteData<TasksPageResult> | undefined): Task[] {
  const tasks = data?.pages.flatMap((page) => page.data) ?? [];
  // Offset pages can briefly overlap after mutations/refetch; keep first occurrence.
  const seen = new Set<string>();
  return tasks.filter((task) => {
    if (seen.has(task.id)) return false;
    seen.add(task.id);
    return true;
  });
}

export function lastPageMeta(
  data: InfiniteData<TasksPageResult> | undefined,
): PaginationMeta | undefined {
  const pages = data?.pages;
  if (!pages?.length) return undefined;
  return pages[pages.length - 1]?.meta;
}

export function useTaskStats() {
  return useQuery({
    queryKey: taskKeys.stats(),
    queryFn: getStats,
  });
}

export function useTaskMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: taskKeys.all });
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
      await queryClient.cancelQueries({ queryKey: taskKeys.all });

      const previousInfinite = queryClient.getQueriesData<InfiniteData<TasksPageResult>>({
        queryKey: [...taskKeys.all, 'infinite'],
      });

      for (const [key, value] of previousInfinite) {
        if (!value) continue;
        queryClient.setQueryData<InfiniteData<TasksPageResult>>(key, {
          ...value,
          pages: value.pages.map((page) => ({
            ...page,
            data: page.data.map((task) => (task.id === id ? { ...task, status } : task)),
          })),
        });
      }

      return { previousInfinite };
    },
    onError: (error: ApiError, _vars, context) => {
      if (context?.previousInfinite) {
        for (const [key, value] of context.previousInfinite) {
          queryClient.setQueryData(key, value);
        }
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
