import { TASK_STATUS, TaskStatus, TASK_STATUSES } from '../../shared/constant/strings';
import { HTTP_STATUS } from '../../shared/common/response';
import { ERROR_CODES } from '../../shared/constant/strings';
import { restError } from '../../shared/helpers/rest-error';

export function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && (TASK_STATUSES as readonly string[]).includes(value);
}

export function normalizeTaskStatus(value: unknown): TaskStatus {
  if (value === null || value === undefined) {
    throw restError(
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      'COMMON.VALIDATION_FAILED',
      ERROR_CODES.VALIDATION_ERROR,
      { issues: [{ field: 'status', message: 'status is required' }] },
    );
  }

  if (typeof value !== 'string' || value.trim() === '') {
    throw restError(
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      'COMMON.VALIDATION_FAILED',
      ERROR_CODES.VALIDATION_ERROR,
      { issues: [{ field: 'status', message: 'status must be a non-empty string' }] },
    );
  }

  const normalized = value.trim().toLowerCase();
  if (!isTaskStatus(normalized)) {
    throw restError(
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      'COMMON.VALIDATION_FAILED',
      ERROR_CODES.VALIDATION_ERROR,
      {
        issues: [
          {
            field: 'status',
            message: `status must be one of: ${TASK_STATUSES.join(', ')}`,
          },
        ],
      },
    );
  }

  return normalized;
}

export function defaultTaskStatus(): TaskStatus {
  return TASK_STATUS.PENDING;
}
