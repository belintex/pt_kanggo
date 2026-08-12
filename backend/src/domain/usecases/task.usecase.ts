import { Actor } from '../entities/actor.entity';
import { buildPaginationMeta, Paginated } from '../entities/pagination.entity';
import {
  CreateTaskInput,
  ListTasksQuery,
  TaskResponse,
  TaskStats,
  toTaskResponse,
  UpdateTaskInput,
} from '../entities/task.entity';
import { TaskPort } from '../ports/task.port';
import { TaskRepositoryDatabase } from '../ports/repository/task.repository';
import { HTTP_STATUS } from '../../shared/common/response';
import { ERROR_CODES, TASK_STATUS, TaskStatus } from '../../shared/constant/strings';
import { restError } from '../../shared/helpers/rest-error';
import { defaultTaskStatus } from '../services/task-status';

function notFound() {
  return restError(HTTP_STATUS.NOT_FOUND, 'TASK.NOT_FOUND', ERROR_CODES.NOT_FOUND);
}

export class TaskUseCase implements TaskPort {
  constructor(private readonly db: TaskRepositoryDatabase) {}

  async List(actor: Actor, query: ListTasksQuery): Promise<Paginated<TaskResponse>> {
    const { rows, total } = await this.db.List(actor.id, query);
    return {
      data: rows.map(toTaskResponse),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async GetById(actor: Actor, id: string): Promise<TaskResponse> {
    const task = await this.db.FindById(actor.id, id);
    if (!task) throw notFound();
    return toTaskResponse(task);
  }

  async Create(actor: Actor, input: CreateTaskInput): Promise<TaskResponse> {
    const created = await this.db.Create(actor.id, {
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? defaultTaskStatus(),
      deadline: input.deadline ?? null,
    });
    return toTaskResponse(created);
  }

  async Update(actor: Actor, id: string, input: UpdateTaskInput): Promise<TaskResponse> {
    const existing = await this.db.FindById(actor.id, id);
    if (!existing) throw notFound();

    const updated = await this.db.Update(actor.id, id, input);
    if (!updated) throw notFound();
    return toTaskResponse(updated);
  }

  async UpdateStatus(actor: Actor, id: string, status: TaskStatus): Promise<TaskResponse> {
    const existing = await this.db.FindById(actor.id, id);
    if (!existing) throw notFound();

    const updated = await this.db.UpdateStatus(actor.id, id, status);
    if (!updated) throw notFound();
    return toTaskResponse(updated);
  }

  async Delete(actor: Actor, id: string): Promise<{ message: string }> {
    const deleted = await this.db.SoftDelete(actor.id, id);
    if (!deleted) throw notFound();
    return { message: 'TASK.DELETED_SUCCESSFULLY' };
  }

  async Stats(actor: Actor): Promise<TaskStats> {
    const counts = await this.db.CountByStatus(actor.id);
    return {
      pending: counts[TASK_STATUS.PENDING],
      'in-progress': counts[TASK_STATUS.IN_PROGRESS],
      done: counts[TASK_STATUS.DONE],
      total:
        counts[TASK_STATUS.PENDING] +
        counts[TASK_STATUS.IN_PROGRESS] +
        counts[TASK_STATUS.DONE],
    };
  }
}

export default TaskUseCase;
