export const TASK_STATUSES = ['pending', 'in-progress', 'done'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  deadline: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskStats = {
  total: number;
  pending: number;
  'in-progress': number;
  done: number;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
};

export type ListQuery = {
  page?: number;
  limit?: number;
  status?: TaskStatus | '';
  search?: string;
};

export type CreateTaskPayload = {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  deadline?: string | null;
};

export type UpdateTaskPayload = Partial<CreateTaskPayload>;

export type UpdateTaskStatusPayload = {
  status: TaskStatus;
};
