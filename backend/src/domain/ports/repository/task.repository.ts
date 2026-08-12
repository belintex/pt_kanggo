import {
  CreateTaskInput,
  ListTasksQuery,
  TaskRecord,
  UpdateTaskInput,
} from '../../entities/task.entity';
import { TaskStatus } from '../../../shared/constant/strings';

export interface TaskRepositoryDatabase {
  List(
    userId: string,
    query: ListTasksQuery,
  ): Promise<{ rows: TaskRecord[]; total: number }>;
  FindById(userId: string, id: string): Promise<TaskRecord | null>;
  Create(userId: string, input: CreateTaskInput): Promise<TaskRecord>;
  Update(userId: string, id: string, input: UpdateTaskInput): Promise<TaskRecord | null>;
  UpdateStatus(userId: string, id: string, status: TaskStatus): Promise<TaskRecord | null>;
  SoftDelete(userId: string, id: string): Promise<boolean>;
  CountByStatus(userId: string): Promise<Record<TaskStatus, number>>;
}
