import jwt from 'jsonwebtoken';
import { config } from '../../src/infrastructure/config';
import { TOKEN_TYPE } from '../../src/shared/constant/strings';

export function makeAccessToken(claims: {
  id: string;
  email: string;
  name: string;
  expiresInSeconds?: number;
  typ?: string;
  secret?: string;
}) {
  return jwt.sign(
    {
      sub: claims.id,
      email: claims.email,
      name: claims.name,
      typ: claims.typ ?? TOKEN_TYPE.ACCESS,
      iss: config.SERVICE_NAME,
    },
    claims.secret ?? config.JWT_SECRET,
    { expiresIn: claims.expiresInSeconds ?? 900 },
  );
}

export function makeExpiredAccessToken(user: { id: string; email: string; name: string }) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      typ: TOKEN_TYPE.ACCESS,
      iss: config.SERVICE_NAME,
    },
    config.JWT_SECRET,
    { expiresIn: -10 },
  );
}
