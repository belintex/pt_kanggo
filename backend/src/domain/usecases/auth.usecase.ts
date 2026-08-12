import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, randomBytes, randomUUID } from 'crypto';
import {
  AccessTokenClaims,
  ClientMetadata,
  LoginRequest,
  LoginResponse,
  LogoutRequest,
  RefreshRequest,
  RegisterRequest,
  TokenPair,
} from '../entities/auth.entity';
import { toUserResponse, UserRecord } from '../entities/user.entity';
import { AuthPort } from '../ports/auth.port';
import { AuthRepositoryDatabase } from '../ports/repository/auth.repository';
import { config } from '../../infrastructure/config';
import { log } from '../../infrastructure/logger';
import { HTTP_STATUS } from '../../shared/common/response';
import { ERROR_CODES, TOKEN_TYPE } from '../../shared/constant/strings';
import { restError } from '../../shared/helpers/rest-error';

const REFRESH_TOKEN_BYTES = 48;
const DUMMY_HASH = '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv';

export function hashRefreshToken(plain: string): string {
  return createHash('sha256').update(plain).digest('hex');
}

function invalidCredentials() {
  return restError(
    HTTP_STATUS.UNAUTHORIZED,
    'AUTH.INVALID_CREDENTIALS',
    ERROR_CODES.UNAUTHORIZED,
  );
}

function invalidRefreshToken() {
  return restError(
    HTTP_STATUS.UNAUTHORIZED,
    'AUTH.INVALID_OR_EXPIRED_REFRESH_TOKEN',
    ERROR_CODES.UNAUTHORIZED,
  );
}

export class AuthUseCase implements AuthPort {
  constructor(private readonly db: AuthRepositoryDatabase) {}

  async Register(input: RegisterRequest, meta: ClientMetadata): Promise<LoginResponse> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.db.FindUserByEmail(email);
    if (existing) {
      throw restError(
        HTTP_STATUS.CONFLICT,
        'AUTH.EMAIL_ALREADY_REGISTERED',
        ERROR_CODES.EMAIL_ALREADY_REGISTERED,
      );
    }

    const passwordHash = await bcrypt.hash(input.password, config.BCRYPT_ROUNDS);
    const user = await this.db.CreateUser({
      name: input.name.trim(),
      email,
      passwordHash,
    });

    const { pair } = await this.issueTokenPair(user, randomUUID(), meta);
    return { ...pair, user: toUserResponse(user) };
  }

  async Login(input: LoginRequest, meta: ClientMetadata): Promise<LoginResponse> {
    const email = input.email.trim().toLowerCase();
    const user = await this.db.FindUserByEmail(email);

    if (!user) {
      await bcrypt.compare(input.password, DUMMY_HASH);
      throw invalidCredentials();
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw invalidCredentials();
    }

    const { pair } = await this.issueTokenPair(user, randomUUID(), meta);
    return { ...pair, user: toUserResponse(user) };
  }

  async Refresh(input: RefreshRequest, meta: ClientMetadata): Promise<TokenPair> {
    const stored = await this.db.FindRefreshTokenByHash(hashRefreshToken(input.refresh_token));
    if (!stored) {
      throw invalidRefreshToken();
    }

    if (stored.revokedAt || stored.replacedBy) {
      const revoked = await this.db.RevokeRefreshTokenFamily(stored.familyId, 'reuse_detected');
      log.warn(
        { family_id: stored.familyId, user_id: stored.userId, revoked },
        'refresh token reuse detected, family revoked',
      );
      throw invalidRefreshToken();
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      throw invalidRefreshToken();
    }

    const user = await this.db.FindUserById(stored.userId);
    if (!user) {
      await this.db.RevokeRefreshTokenFamily(stored.familyId, 'user_missing');
      throw invalidRefreshToken();
    }

    const tokens = await this.issueTokenPair(user, stored.familyId, meta);
    const rotated = await this.db.MarkRefreshTokenRotated(stored.id, tokens.refreshTokenId);
    if (!rotated) {
      await this.db.RevokeRefreshTokenFamily(stored.familyId, 'concurrent_rotation');
      throw invalidRefreshToken();
    }

    return tokens.pair;
  }

  async Logout(input: LogoutRequest): Promise<{ message: string }> {
    const stored = await this.db.FindRefreshTokenByHash(hashRefreshToken(input.refresh_token));
    if (stored && !stored.revokedAt) {
      await this.db.RevokeRefreshToken(stored.id, 'logout');
    }
    return { message: 'AUTH.LOGGED_OUT_SUCCESSFULLY' };
  }

  async Me(userId: string) {
    const user = await this.db.FindUserById(userId);
    if (!user) {
      throw restError(HTTP_STATUS.UNAUTHORIZED, 'AUTH.UNAUTHORIZED', ERROR_CODES.UNAUTHORIZED);
    }
    return toUserResponse(user);
  }

  private async issueTokenPair(
    user: UserRecord,
    familyId: string,
    meta: ClientMetadata,
  ): Promise<{ pair: TokenPair; refreshTokenId: string }> {
    const accessTtlSeconds = config.ACCESS_TOKEN_TTL_MINUTES * 60;
    const refreshTtlSeconds = config.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;

    const claims: AccessTokenClaims = {
      sub: user.id,
      email: user.email,
      name: user.name,
      typ: TOKEN_TYPE.ACCESS,
      iss: config.SERVICE_NAME,
    };
    const accessToken = jwt.sign(claims, config.JWT_SECRET, { expiresIn: accessTtlSeconds });

    const refreshTokenPlain = randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
    const record = await this.db.CreateRefreshToken({
      userId: user.id,
      tokenHash: hashRefreshToken(refreshTokenPlain),
      familyId,
      expiresAt: new Date(Date.now() + refreshTtlSeconds * 1000),
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ?? null,
    });

    const pair: TokenPair = {
      access_token: accessToken,
      refresh_token: refreshTokenPlain,
      token_type: 'Bearer',
      expires_in: accessTtlSeconds,
      refresh_expires_in: refreshTtlSeconds,
    };

    return { pair, refreshTokenId: record.id };
  }
}

export default AuthUseCase;
