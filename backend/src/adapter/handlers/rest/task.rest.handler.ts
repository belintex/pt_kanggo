import { Request, Response, Router } from 'express';
import { TaskPort } from '../../../domain/ports/task.port';
import { HTTP_STATUS } from '../../../shared/common/response';
import { RestService, RestServiceRegistration } from '../../../shared/common/route';
import { parseOrThrow } from '../../../shared/validation/parse';
import {
  createTaskSchema,
  listTasksSchema,
  taskIdSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '../../../shared/validation/schemas';
import { authenticateJWT, requireActor } from '../../../infrastructure/middleware/auth';
import {
  createTaskRateLimit,
  defaultRateLimit,
} from '../../../infrastructure/middleware/rate-limit';

export class TaskRestService implements RestService {
  private readonly router: Router = Router();
  readonly prefix = '/api/tasks' as const;

  constructor(private readonly usecase: TaskPort) {
    this.router.use(authenticateJWT);
    this.router.get('/', defaultRateLimit, this.List.bind(this));
    this.router.get('/stats', defaultRateLimit, this.Stats.bind(this));
    this.router.get('/:id', defaultRateLimit, this.GetById.bind(this));
    this.router.post('/', createTaskRateLimit, this.Create.bind(this));
    this.router.put('/:id', defaultRateLimit, this.Update.bind(this));
    this.router.patch('/:id/status', defaultRateLimit, this.UpdateStatus.bind(this));
    this.router.delete('/:id', defaultRateLimit, this.Delete.bind(this));
  }

  register(): RestServiceRegistration {
    return { prefix: this.prefix, router: this.router };
  }

  private async List(req: Request, res: Response) {
    try {
      const actor = requireActor(req);
      const query = parseOrThrow(listTasksSchema, req.query);
      const result = await this.usecase.List(actor, query);
      return res.rest.okWithMeta(result.data, result.meta);
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async Stats(req: Request, res: Response) {
    try {
      const actor = requireActor(req);
      const result = await this.usecase.Stats(actor);
      return res.rest.ok(result);
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async GetById(req: Request, res: Response) {
    try {
      const actor = requireActor(req);
      const { id } = parseOrThrow(taskIdSchema, req.params);
      const result = await this.usecase.GetById(actor, id);
      return res.rest.ok(result);
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async Create(req: Request, res: Response) {
    try {
      const actor = requireActor(req);
      const body = parseOrThrow(createTaskSchema, req.body);
      const result = await this.usecase.Create(actor, body);
      return res.rest.okWithMessage(result, 'TASK.CREATED_SUCCESSFULLY', HTTP_STATUS.CREATED);
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async Update(req: Request, res: Response) {
    try {
      const actor = requireActor(req);
      const { id } = parseOrThrow(taskIdSchema, req.params);
      const body = parseOrThrow(updateTaskSchema, req.body);
      const result = await this.usecase.Update(actor, id, body);
      return res.rest.okWithMessage(result, 'TASK.UPDATED_SUCCESSFULLY');
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async UpdateStatus(req: Request, res: Response) {
    try {
      const actor = requireActor(req);
      const { id } = parseOrThrow(taskIdSchema, req.params);
      const body = parseOrThrow(updateTaskStatusSchema, req.body);
      const result = await this.usecase.UpdateStatus(actor, id, body.status);
      return res.rest.okWithMessage(result, 'TASK.STATUS_UPDATED');
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async Delete(req: Request, res: Response) {
    try {
      const actor = requireActor(req);
      const { id } = parseOrThrow(taskIdSchema, req.params);
      const result = await this.usecase.Delete(actor, id);
      return res.rest.okWithMessage(null, result.message);
    } catch (err) {
      return res.rest.error(err);
    }
  }
}

export default TaskRestService;
