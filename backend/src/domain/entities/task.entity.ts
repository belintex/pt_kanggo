import { TaskStatus } from '../../shared/constant/strings';
import { SortOrder, TaskSortField } from '../../shared/constant/strings';

export type TaskRecord = {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
};

export type TaskResponse = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  deadline: string | null;
  created_at: string;
  updated_at: string;
};

export type CreateTaskInput = {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  deadline?: Date | null;
};

export type UpdateTaskInput = {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  deadline?: Date | null;
};

export type ListTasksQuery = {
  page: number;
  limit: number;
  search?: string;
  status?: TaskStatus;
  sort_by: TaskSortField;
  sort_order: SortOrder;
};

export type TaskStats = {
  pending: number;
  'in-progress': number;
  done: number;
  total: number;
};

function formatDeadline(deadline: Date | null): string | null {
  if (!deadline) return null;
  return deadline.toISOString().slice(0, 10);
}

export function toTaskResponse(task: TaskRecord): TaskResponse {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    deadline: formatDeadline(task.deadline),
    created_at: task.createdAt.toISOString(),
    updated_at: task.updatedAt.toISOString(),
  };
}
