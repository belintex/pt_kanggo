import { Actor } from '../entities/actor.entity';
import { Paginated } from '../entities/pagination.entity';
import {
  CreateTaskInput,
  ListTasksQuery,
  TaskResponse,
  TaskStats,
  UpdateTaskInput,
} from '../entities/task.entity';
import { TaskStatus } from '../../shared/constant/strings';

export interface TaskPort {
  List(actor: Actor, query: ListTasksQuery): Promise<Paginated<TaskResponse>>;
  GetById(actor: Actor, id: string): Promise<TaskResponse>;
  Create(actor: Actor, input: CreateTaskInput): Promise<TaskResponse>;
  Update(actor: Actor, id: string, input: UpdateTaskInput): Promise<TaskResponse>;
  UpdateStatus(actor: Actor, id: string, status: TaskStatus): Promise<TaskResponse>;
  Delete(actor: Actor, id: string): Promise<{ message: string }>;
  Stats(actor: Actor): Promise<TaskStats>;
}
