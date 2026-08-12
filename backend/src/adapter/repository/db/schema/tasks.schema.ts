import { char, date, index, mysqlEnum, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { users } from './users.schema';

export const tasks = mysqlTable(
  'tasks',
  {
    id: char('id', { length: 36 }).primaryKey(),
    userId: char('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    status: mysqlEnum('status', ['pending', 'in-progress', 'done']).notNull().default('pending'),
    deadline: date('deadline', { mode: 'date' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => [
    index('idx_tasks_user_status').on(table.userId, table.status),
    index('idx_tasks_user_deleted').on(table.userId, table.deletedAt),
  ],
);

export type TasksRow = typeof tasks.$inferSelect;
export type TasksInsert = typeof tasks.$inferInsert;
