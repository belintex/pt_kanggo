import { z, ZodType } from 'zod';
import { HTTP_STATUS } from '../common/response';
import { ERROR_CODES } from '../constant/strings';
import { restError } from '../helpers/rest-error';

export type FieldIssue = { field: string; message: string };

function toFieldIssues(error: z.ZodError): FieldIssue[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : '(root)',
    message: issue.message,
  }));
}

export function parseOrThrow<T extends ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (result.success) {
    return result.data;
  }

  throw restError(
    HTTP_STATUS.UNPROCESSABLE_ENTITY,
    'COMMON.VALIDATION_FAILED',
    ERROR_CODES.VALIDATION_ERROR,
    { issues: toFieldIssues(result.error) },
  );
}
