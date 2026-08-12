import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/lib/api-client';
import type {
  CreateTaskPayload,
  ListQuery,
  PaginationMeta,
  Task,
  TaskStats,
  UpdateTaskPayload,
  UpdateTaskStatusPayload,
} from '@/features/tasks/types';

export async function listTasks(query: ListQuery = {}) {
  const params: Record<string, string | number> = {
    page: query.page ?? 1,
    limit: query.limit ?? 10,
  };

  if (query.status) {
    params.status = query.status;
  }
  if (query.search) {
    params.search = query.search;
  }

  const response = await apiGet<Task[]>('/api/tasks', params);
  return {
    data: response.data,
    meta: response.meta as PaginationMeta,
  };
}

export async function getStats() {
  const response = await apiGet<TaskStats>('/api/tasks/stats');
  return response.data;
}

export async function createTask(payload: CreateTaskPayload) {
  const response = await apiPost<Task>('/api/tasks', payload);
  return response.data;
}

export async function updateTask(id: string, payload: UpdateTaskPayload) {
  const response = await apiPut<Task>(`/api/tasks/${id}`, payload);
  return response.data;
}

export async function updateTaskStatus(id: string, payload: UpdateTaskStatusPayload) {
  const response = await apiPatch<Task>(`/api/tasks/${id}/status`, payload);
  return response.data;
}

export async function deleteTask(id: string) {
  const response = await apiDelete<null>(`/api/tasks/${id}`);
  return response.data;
}
