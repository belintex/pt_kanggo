import { and, asc, count, desc, eq, isNull, like, sql } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import {
  CreateTaskInput,
  ListTasksQuery,
  TaskRecord,
  UpdateTaskInput,
} from '../../../domain/entities/task.entity';
import { TaskRepositoryDatabase } from '../../../domain/ports/repository/task.repository';
import { db as defaultDb, Database } from '../../../infrastructure/database/client';
import { TASK_STATUS, TaskStatus } from '../../../shared/constant/strings';
import { tasks, TasksRow } from './schema';

function mapTask(row: TasksRow): TaskRecord {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description,
    status: row.status as TaskStatus,
    deadline: row.deadline,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

function sortColumn(sortBy: ListTasksQuery['sort_by']) {
  switch (sortBy) {
    case 'title':
      return tasks.title;
    case 'deadline':
      return tasks.deadline;
    case 'status':
      return tasks.status;
    case 'created_at':
    default:
      return tasks.createdAt;
  }
}

export class TaskDB implements TaskRepositoryDatabase {
  constructor(private readonly db: Database = defaultDb) {}

  async List(
    userId: string,
    query: ListTasksQuery,
  ): Promise<{ rows: TaskRecord[]; total: number }> {
    const conditions = [eq(tasks.userId, userId), isNull(tasks.deletedAt)];
    if (query.status) {
      conditions.push(eq(tasks.status, query.status));
    }
    if (query.search) {
      conditions.push(like(tasks.title, `%${query.search}%`));
    }
    const where = and(...conditions);

    const [totalRow] = await this.db.select({ total: count() }).from(tasks).where(where);
    const total = Number(totalRow?.total ?? 0);

    // Secondary sort by id keeps LIMIT/OFFSET stable when primary values tie
    // (e.g. bulk-seeded rows sharing the same created_at).
    const primary =
      query.sort_order === 'asc' ? asc(sortColumn(query.sort_by)) : desc(sortColumn(query.sort_by));
    const tieBreaker = query.sort_order === 'asc' ? asc(tasks.id) : desc(tasks.id);

    const offset = (query.page - 1) * query.limit;
    const rows = await this.db
      .select()
      .from(tasks)
      .where(where)
      .orderBy(primary, tieBreaker)
      .limit(query.limit)
      .offset(offset);

    return { rows: rows.map(mapTask), total };
  }

  async FindById(userId: string, id: string): Promise<TaskRecord | null> {
    const [row] = await this.db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId), isNull(tasks.deletedAt)))
      .limit(1);
    return row ? mapTask(row) : null;
  }

  async Create(userId: string, input: CreateTaskInput): Promise<TaskRecord> {
    const id = randomUUID();
    await this.db.insert(tasks).values({
      id,
      userId,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? TASK_STATUS.PENDING,
      deadline: input.deadline ?? null,
    });
    const created = await this.FindById(userId, id);
    if (!created) {
      throw new Error('failed to load created task');
    }
    return created;
  }

  async Update(userId: string, id: string, input: UpdateTaskInput): Promise<TaskRecord | null> {
    const patch: Partial<TasksRow> = { updatedAt: new Date() };
    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = input.description;
    if (input.status !== undefined) patch.status = input.status;
    if (input.deadline !== undefined) patch.deadline = input.deadline;

    await this.db
      .update(tasks)
      .set(patch)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId), isNull(tasks.deletedAt)));

    return this.FindById(userId, id);
  }

  async UpdateStatus(
    userId: string,
    id: string,
    status: TaskStatus,
  ): Promise<TaskRecord | null> {
    await this.db
      .update(tasks)
      .set({ status, updatedAt: new Date() })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId), isNull(tasks.deletedAt)));
    return this.FindById(userId, id);
  }

  async SoftDelete(userId: string, id: string): Promise<boolean> {
    const result = await this.db
      .update(tasks)
      .set({ deletedAt: sql`now()`, updatedAt: sql`now()` })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId), isNull(tasks.deletedAt)));
    return (result[0]?.affectedRows ?? 0) > 0;
  }

  async CountByStatus(userId: string): Promise<Record<TaskStatus, number>> {
    const rows = await this.db
      .select({ status: tasks.status, total: count() })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), isNull(tasks.deletedAt)))
      .groupBy(tasks.status);

    const result: Record<TaskStatus, number> = {
      [TASK_STATUS.PENDING]: 0,
      [TASK_STATUS.IN_PROGRESS]: 0,
      [TASK_STATUS.DONE]: 0,
    };
    for (const row of rows) {
      result[row.status as TaskStatus] = Number(row.total);
    }
    return result;
  }
}

export default TaskDB;
