import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Actor } from '../../domain/entities/actor.entity';
import { HTTP_STATUS } from '../../shared/common/response';
import { ERROR_CODES, TOKEN_TYPE } from '../../shared/constant/strings';
import { restError } from '../../shared/helpers/rest-error';
import { config } from '../config';
import { enrichLogContext } from '../logger';

interface AccessTokenPayload {
  sub?: string;
  email?: string;
  name?: string;
  typ?: string;
  iss?: string;
}

function unauthorized(message: string) {
  return restError(HTTP_STATUS.UNAUTHORIZED, message, ERROR_CODES.UNAUTHORIZED);
}

export function authenticateJWT(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.rest.error(unauthorized('AUTH.MISSING_AUTHORIZATION_HEADER'));
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return res.rest.error(unauthorized('AUTH.MISSING_AUTHORIZATION_HEADER'));
  }

  let payload: AccessTokenPayload;
  try {
    payload = jwt.verify(token, config.JWT_SECRET, {
      issuer: config.SERVICE_NAME,
    }) as AccessTokenPayload;
  } catch (err) {
    const expired = err instanceof jwt.TokenExpiredError;
    return res.rest.error(unauthorized(expired ? 'AUTH.TOKEN_HAS_EXPIRED' : 'AUTH.INVALID_TOKEN'));
  }

  if (payload.typ !== TOKEN_TYPE.ACCESS) {
    return res.rest.error(unauthorized('AUTH.INVALID_TOKEN'));
  }
  if (!payload.sub || !payload.email || !payload.name) {
    return res.rest.error(unauthorized('AUTH.INVALID_TOKEN'));
  }

  const actor: Actor = {
    id: payload.sub,
    email: payload.email,
    name: payload.name,
  };

  req.actor = actor;
  req.context = {
    ...req.context,
    userId: actor.id,
    email: actor.email,
  };
  enrichLogContext({ user: actor.email, user_id: actor.id });

  return next();
}

export function requireActor(req: Request): Actor {
  if (!req.actor) {
    throw unauthorized('AUTH.UNAUTHORIZED');
  }
  return req.actor;
}
