import { Actor } from '../../domain/entities/actor.entity';
import { RequestContext } from '../../infrastructure/logger';
import { APIResponseInterface } from '../common/response';

declare global {
  namespace Express {
    interface Request {
      context: RequestContext;
      actor?: Actor;
    }
    interface Response {
      rest: APIResponseInterface;
    }
  }
}

export {};
