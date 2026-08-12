import { randomUUID } from 'crypto';
import {
  CreateTaskInput,
  ListTasksQuery,
  TaskRecord,
  UpdateTaskInput,
} from '../../src/domain/entities/task.entity';
import { TaskRepositoryDatabase } from '../../src/domain/ports/repository/task.repository';
import { TASK_STATUS, TaskStatus } from '../../src/shared/constant/strings';

export class TaskRepositoryFake implements TaskRepositoryDatabase {
  tasks = new Map<string, TaskRecord>();

  seed(task: Partial<TaskRecord> & { userId: string; title: string }): TaskRecord {
    const now = new Date();
    const record: TaskRecord = {
      id: task.id ?? randomUUID(),
      userId: task.userId,
      title: task.title,
      description: task.description ?? null,
      status: task.status ?? TASK_STATUS.PENDING,
      deadline: task.deadline ?? null,
      createdAt: task.createdAt ?? now,
      updatedAt: task.updatedAt ?? now,
      deletedAt: task.deletedAt ?? null,
    };
    this.tasks.set(record.id, record);
    return record;
  }

  async List(
    userId: string,
    query: ListTasksQuery,
  ): Promise<{ rows: TaskRecord[]; total: number }> {
    let rows = [...this.tasks.values()].filter(
      (t) => t.userId === userId && t.deletedAt === null,
    );
    if (query.status) rows = rows.filter((t) => t.status === query.status);
    if (query.search) {
      const needle = query.search.toLowerCase();
      rows = rows.filter((t) => t.title.toLowerCase().includes(needle));
    }

    rows.sort((a, b) => {
      const dir = query.sort_order === 'asc' ? 1 : -1;
      const av =
        query.sort_by === 'title'
          ? a.title
          : query.sort_by === 'status'
            ? a.status
            : query.sort_by === 'deadline'
              ? (a.deadline?.getTime() ?? 0)
              : a.createdAt.getTime();
      const bv =
        query.sort_by === 'title'
          ? b.title
          : query.sort_by === 'status'
            ? b.status
            : query.sort_by === 'deadline'
              ? (b.deadline?.getTime() ?? 0)
              : b.createdAt.getTime();
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      if (a.id < b.id) return -1 * dir;
      if (a.id > b.id) return 1 * dir;
      return 0;
    });

    const total = rows.length;
    const start = (query.page - 1) * query.limit;
    return { rows: rows.slice(start, start + query.limit), total };
  }

  async FindById(userId: string, id: string): Promise<TaskRecord | null> {
    const task = this.tasks.get(id);
    if (!task || task.userId !== userId || task.deletedAt) return null;
    return task;
  }

  async Create(userId: string, input: CreateTaskInput): Promise<TaskRecord> {
    return this.seed({
      userId,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? TASK_STATUS.PENDING,
      deadline: input.deadline ?? null,
    });
  }

  async Update(userId: string, id: string, input: UpdateTaskInput): Promise<TaskRecord | null> {
    const task = await this.FindById(userId, id);
    if (!task) return null;
    if (input.title !== undefined) task.title = input.title;
    if (input.description !== undefined) task.description = input.description;
    if (input.status !== undefined) task.status = input.status;
    if (input.deadline !== undefined) task.deadline = input.deadline;
    task.updatedAt = new Date(task.updatedAt.getTime() + 1000);
    return task;
  }

  async UpdateStatus(
    userId: string,
    id: string,
    status: TaskStatus,
  ): Promise<TaskRecord | null> {
    return this.Update(userId, id, { status });
  }

  async SoftDelete(userId: string, id: string): Promise<boolean> {
    const task = await this.FindById(userId, id);
    if (!task) return false;
    task.deletedAt = new Date();
    return true;
  }

  async CountByStatus(userId: string): Promise<Record<TaskStatus, number>> {
    const result: Record<TaskStatus, number> = {
      [TASK_STATUS.PENDING]: 0,
      [TASK_STATUS.IN_PROGRESS]: 0,
      [TASK_STATUS.DONE]: 0,
    };
    for (const task of this.tasks.values()) {
      if (task.userId === userId && !task.deletedAt) {
        result[task.status] += 1;
      }
    }
    return result;
  }
}
