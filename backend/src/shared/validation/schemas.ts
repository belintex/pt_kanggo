import { z } from 'zod';
import {
  PAGINATION,
  SORT_ORDERS,
  SORTABLE_TASK_FIELDS,
  TASK_STATUSES,
} from '../constant/strings';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function dateOnly() {
  return z
    .string()
    .regex(DATE_ONLY, 'must be formatted as YYYY-MM-DD')
    .transform((value, ctx) => {
      const parsed = new Date(`${value}T00:00:00.000Z`);
      if (Number.isNaN(parsed.getTime())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'is not a valid calendar date' });
        return z.NEVER;
      }
      return parsed;
    });
}

const pageQuery = z.coerce.number().int().min(1).default(PAGINATION.DEFAULT_PAGE);
const limitQuery = z.coerce
  .number()
  .int()
  .min(1)
  .max(PAGINATION.MAX_LIMIT)
  .default(PAGINATION.DEFAULT_LIMIT);

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'name is required').max(100),
  email: z.string().trim().email('must be a valid email').max(255).toLowerCase(),
  password: z.string().min(8, 'password must be at least 8 characters').max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().email('must be a valid email').max(255).toLowerCase(),
  password: z.string().min(1, 'password is required').max(200),
});

export const refreshSchema = z.object({
  refresh_token: z.string().min(1, 'refresh_token is required').max(500),
});

export const logoutSchema = refreshSchema;

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'title is required')
    .max(255, 'title must be at most 255 characters'),
  description: z.string().trim().max(5000).nullish(),
  status: z.enum(TASK_STATUSES).optional(),
  deadline: dateOnly().nullish(),
});

export const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'title is required')
    .max(255, 'title must be at most 255 characters')
    .optional(),
  description: z.string().trim().max(5000).nullish(),
  status: z.enum(TASK_STATUSES).optional(),
  deadline: dateOnly().nullish(),
});

export const updateTaskStatusSchema = z.object({
  status: z.enum(TASK_STATUSES),
});

export const listTasksSchema = z.object({
  page: pageQuery,
  limit: limitQuery,
  search: z.string().trim().min(1).max(150).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  sort_by: z.enum(SORTABLE_TASK_FIELDS).default('created_at'),
  sort_order: z.enum(SORT_ORDERS).default('desc'),
});

export const taskIdSchema = z.object({
  id: z.string().uuid('must be a valid UUID'),
});
