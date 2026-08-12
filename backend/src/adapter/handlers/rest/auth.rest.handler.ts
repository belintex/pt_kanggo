import { Request, Response, Router } from 'express';
import { AuthPort } from '../../../domain/ports/auth.port';
import { HTTP_STATUS } from '../../../shared/common/response';
import { RestService, RestServiceRegistration } from '../../../shared/common/route';
import { parseOrThrow } from '../../../shared/validation/parse';
import {
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
} from '../../../shared/validation/schemas';
import { authenticateJWT, requireActor } from '../../../infrastructure/middleware/auth';
import {
  defaultRateLimit,
  publicRateLimit,
} from '../../../infrastructure/middleware/rate-limit';

export class AuthRestService implements RestService {
  private readonly router: Router = Router();
  readonly prefix = '/api/auth' as const;

  constructor(private readonly usecase: AuthPort) {
    this.router.post('/register', publicRateLimit, this.Register.bind(this));
    this.router.post('/login', publicRateLimit, this.Login.bind(this));
    this.router.post('/refresh', publicRateLimit, this.Refresh.bind(this));
    this.router.post('/logout', publicRateLimit, this.Logout.bind(this));
    this.router.get('/me', authenticateJWT, defaultRateLimit, this.Me.bind(this));
  }

  register(): RestServiceRegistration {
    return { prefix: this.prefix, router: this.router };
  }

  private clientMetadata(req: Request) {
    return { ip: req.ip ?? null, userAgent: req.get('user-agent') ?? null };
  }

  private async Register(req: Request, res: Response) {
    try {
      const body = parseOrThrow(registerSchema, req.body);
      const result = await this.usecase.Register(body, this.clientMetadata(req));
      return res.rest.okWithMessage(result, 'AUTH.REGISTERED_SUCCESSFULLY', HTTP_STATUS.CREATED);
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async Login(req: Request, res: Response) {
    try {
      const body = parseOrThrow(loginSchema, req.body);
      const result = await this.usecase.Login(body, this.clientMetadata(req));
      return res.rest.ok(result);
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async Refresh(req: Request, res: Response) {
    try {
      const body = parseOrThrow(refreshSchema, req.body);
      const result = await this.usecase.Refresh(body, this.clientMetadata(req));
      return res.rest.ok(result);
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async Logout(req: Request, res: Response) {
    try {
      const body = parseOrThrow(logoutSchema, req.body);
      const result = await this.usecase.Logout(body);
      return res.rest.okWithMessage(null, result.message, HTTP_STATUS.OK);
    } catch (err) {
      return res.rest.error(err);
    }
  }

  private async Me(req: Request, res: Response) {
    try {
      const actor = requireActor(req);
      const result = await this.usecase.Me(actor.id);
      return res.rest.ok(result);
    } catch (err) {
      return res.rest.error(err);
    }
  }
}

export default AuthRestService;
