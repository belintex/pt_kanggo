import { Router } from 'express';
import AuthRestService from '../../adapter/handlers/rest/auth.rest.handler';
import HealthRestService from '../../adapter/handlers/rest/health.rest.handler';
import TaskRestService from '../../adapter/handlers/rest/task.rest.handler';
import AuthDB from '../../adapter/repository/db/auth.db';
import HealthDB from '../../adapter/repository/db/health.db';
import TaskDB from '../../adapter/repository/db/task.db';
import { AuthRepositoryDatabase } from '../../domain/ports/repository/auth.repository';
import { HealthRepositoryDatabase } from '../../domain/ports/repository/health.repository';
import { TaskRepositoryDatabase } from '../../domain/ports/repository/task.repository';
import AuthUseCase from '../../domain/usecases/auth.usecase';
import HealthUseCase from '../../domain/usecases/health.usecase';
import TaskUseCase from '../../domain/usecases/task.usecase';

export type RouteDeps = {
  authRepo?: AuthRepositoryDatabase;
  taskRepo?: TaskRepositoryDatabase;
  healthRepo?: HealthRepositoryDatabase;
};

export type Wiring = {
  router: Router;
};

/**
 * Composition root: concrete adapters are constructed here and injected into the
 * usecases through their ports. Tests may override repositories via `deps`.
 */
export function RegisterRoutes(deps: RouteDeps = {}): Wiring {
  const authDb = deps.authRepo ?? new AuthDB();
  const taskDb = deps.taskRepo ?? new TaskDB();
  const healthDb = deps.healthRepo ?? new HealthDB();

  const authUseCase = new AuthUseCase(authDb);
  const taskUseCase = new TaskUseCase(taskDb);
  const healthUseCase = new HealthUseCase(healthDb);

  const services = [
    new HealthRestService(healthUseCase),
    new AuthRestService(authUseCase),
    new TaskRestService(taskUseCase),
  ];

  const router = Router();
  for (const service of services) {
    const { prefix, router: serviceRouter } = service.register();
    router.use(prefix, serviceRouter);
  }

  return { router };
}
