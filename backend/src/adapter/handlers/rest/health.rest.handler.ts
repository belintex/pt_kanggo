import { Request, Response, Router } from 'express';
import { HealthPort } from '../../../domain/ports/health.port';
import { HTTP_STATUS } from '../../../shared/common/response';
import { RestService, RestServiceRegistration } from '../../../shared/common/route';

export class HealthRestService implements RestService {
  private readonly router: Router = Router();
  readonly prefix = '/api/health' as const;

  constructor(private readonly usecase: HealthPort) {
    this.router.get('/', this.Check.bind(this));
  }

  register(): RestServiceRegistration {
    return { prefix: this.prefix, router: this.router };
  }

  private async Check(_req: Request, res: Response) {
    try {
      const result = await this.usecase.Check();
      const status =
        result.status === 'ok' ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;
      return res.rest.ok(result, status);
    } catch (err) {
      return res.rest.error(err);
    }
  }
}

export default HealthRestService;
