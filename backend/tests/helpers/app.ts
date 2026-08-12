import { Express } from 'express';
import { createServer } from '../../src/infrastructure/server';
import { AuthRepositoryFake } from '../fakes/auth.repository.fake';
import { TaskRepositoryFake } from '../fakes/task.repository.fake';

export type TestApp = {
  app: Express;
  authRepo: AuthRepositoryFake;
  taskRepo: TaskRepositoryFake;
};

export function buildTestApp(): TestApp {
  const authRepo = new AuthRepositoryFake();
  const taskRepo = new TaskRepositoryFake();
  const app = createServer({
    authRepo,
    taskRepo,
    healthRepo: { Ping: async () => true },
  });
  return { app, authRepo, taskRepo };
}
