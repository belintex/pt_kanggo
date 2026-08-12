import { char, index, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { users } from './users.schema';

export const refreshTokens = mysqlTable(
  'refresh_tokens',
  {
    id: char('id', { length: 36 }).primaryKey(),
    userId: char('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: char('token_hash', { length: 64 }).notNull().unique(),
    familyId: char('family_id', { length: 36 }).notNull(),
    replacedBy: char('replaced_by', { length: 36 }),
    userAgent: varchar('user_agent', { length: 255 }),
    ip: varchar('ip', { length: 64 }),
    revokedAt: timestamp('revoked_at'),
    revokedReason: text('revoked_reason'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('idx_refresh_tokens_user_id').on(table.userId),
    index('idx_refresh_tokens_family_id').on(table.familyId),
    index('idx_refresh_tokens_expires_at').on(table.expiresAt),
  ],
);

export type RefreshTokensRow = typeof refreshTokens.$inferSelect;
export type RefreshTokensInsert = typeof refreshTokens.$inferInsert;
