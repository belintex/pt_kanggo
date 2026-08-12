import { and, eq, isNull, sql } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { CreateRefreshTokenInput, RefreshTokenRecord } from '../../../domain/entities/auth.entity';
import { UserRecord } from '../../../domain/entities/user.entity';
import { AuthRepositoryDatabase } from '../../../domain/ports/repository/auth.repository';
import { db as defaultDb, Database } from '../../../infrastructure/database/client';
import { refreshTokens, RefreshTokensRow, users, UsersRow } from './schema';

function mapUser(row: UsersRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapRefreshToken(row: RefreshTokensRow): RefreshTokenRecord {
  return {
    id: row.id,
    userId: row.userId,
    tokenHash: row.tokenHash,
    familyId: row.familyId,
    replacedBy: row.replacedBy,
    revokedAt: row.revokedAt,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
  };
}

export class AuthDB implements AuthRepositoryDatabase {
  constructor(private readonly db: Database = defaultDb) {}

  async FindUserByEmail(email: string): Promise<UserRecord | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return row ? mapUser(row) : null;
  }

  async FindUserById(userId: string): Promise<UserRecord | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    return row ? mapUser(row) : null;
  }

  async CreateUser(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRecord> {
    const id = randomUUID();
    await this.db.insert(users).values({
      id,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
    });
    const created = await this.FindUserById(id);
    if (!created) {
      throw new Error('failed to load created user');
    }
    return created;
  }

  async CreateRefreshToken(input: CreateRefreshTokenInput): Promise<RefreshTokenRecord> {
    const id = randomUUID();
    await this.db.insert(refreshTokens).values({
      id,
      userId: input.userId,
      tokenHash: input.tokenHash,
      familyId: input.familyId,
      expiresAt: input.expiresAt,
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
    });
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.id, id))
      .limit(1);
    return mapRefreshToken(row);
  }

  async FindRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);
    return row ? mapRefreshToken(row) : null;
  }

  async MarkRefreshTokenRotated(id: string, replacedBy: string): Promise<boolean> {
    const result = await this.db
      .update(refreshTokens)
      .set({ replacedBy })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.replacedBy), isNull(refreshTokens.revokedAt)));
    return (result[0]?.affectedRows ?? 0) > 0;
  }

  async RevokeRefreshToken(id: string, reason: string): Promise<boolean> {
    const result = await this.db
      .update(refreshTokens)
      .set({ revokedAt: sql`now()`, revokedReason: reason })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)));
    return (result[0]?.affectedRows ?? 0) > 0;
  }

  async RevokeRefreshTokenFamily(familyId: string, reason: string): Promise<number> {
    const result = await this.db
      .update(refreshTokens)
      .set({ revokedAt: sql`now()`, revokedReason: reason })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
    return result[0]?.affectedRows ?? 0;
  }
}

export default AuthDB;
