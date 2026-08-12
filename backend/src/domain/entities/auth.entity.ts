import { UserResponse } from './user.entity';

export type ClientMetadata = {
  ip: string | null;
  userAgent: string | null;
};

export type RegisterRequest = {
  name: string;
  email: string;
  password: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RefreshRequest = {
  refresh_token: string;
};

export type LogoutRequest = {
  refresh_token: string;
};

export type TokenPair = {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_expires_in: number;
};

export type LoginResponse = TokenPair & {
  user: UserResponse;
};

export type AccessTokenClaims = {
  sub: string;
  email: string;
  name: string;
  typ: string;
  iss: string;
};

export type RefreshTokenRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  replacedBy: string | null;
  revokedAt: Date | null;
  expiresAt: Date;
  createdAt: Date;
};

export type CreateRefreshTokenInput = {
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
  ip?: string | null;
  userAgent?: string | null;
};
