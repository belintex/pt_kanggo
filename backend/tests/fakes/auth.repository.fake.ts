import { randomUUID } from 'crypto';
import {
  CreateRefreshTokenInput,
  RefreshTokenRecord,
} from '../../src/domain/entities/auth.entity';
import { UserRecord } from '../../src/domain/entities/user.entity';
import { AuthRepositoryDatabase } from '../../src/domain/ports/repository/auth.repository';

export class AuthRepositoryFake implements AuthRepositoryDatabase {
  users = new Map<string, UserRecord>();
  refreshTokens = new Map<string, RefreshTokenRecord & { revokedReason?: string | null }>();

  async FindUserByEmail(email: string): Promise<UserRecord | null> {
    for (const user of this.users.values()) {
      if (user.email === email) return user;
    }
    return null;
  }

  async FindUserById(userId: string): Promise<UserRecord | null> {
    return this.users.get(userId) ?? null;
  }

  async CreateUser(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRecord> {
    const now = new Date();
    const user: UserRecord = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(user.id, user);
    return user;
  }

  async CreateRefreshToken(input: CreateRefreshTokenInput): Promise<RefreshTokenRecord> {
    const record: RefreshTokenRecord & { revokedReason?: string | null } = {
      id: randomUUID(),
      userId: input.userId,
      tokenHash: input.tokenHash,
      familyId: input.familyId,
      replacedBy: null,
      revokedAt: null,
      expiresAt: input.expiresAt,
      createdAt: new Date(),
      revokedReason: null,
    };
    this.refreshTokens.set(record.id, record);
    return record;
  }

  async FindRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    for (const token of this.refreshTokens.values()) {
      if (token.tokenHash === tokenHash) return token;
    }
    return null;
  }

  async MarkRefreshTokenRotated(id: string, replacedBy: string): Promise<boolean> {
    const token = this.refreshTokens.get(id);
    if (!token || token.replacedBy || token.revokedAt) return false;
    token.replacedBy = replacedBy;
    return true;
  }

  async RevokeRefreshToken(id: string, reason: string): Promise<boolean> {
    const token = this.refreshTokens.get(id);
    if (!token || token.revokedAt) return false;
    token.revokedAt = new Date();
    token.revokedReason = reason;
    return true;
  }

  async RevokeRefreshTokenFamily(familyId: string, reason: string): Promise<number> {
    let count = 0;
    for (const token of this.refreshTokens.values()) {
      if (token.familyId === familyId && !token.revokedAt) {
        token.revokedAt = new Date();
        token.revokedReason = reason;
        count += 1;
      }
    }
    return count;
  }
}
