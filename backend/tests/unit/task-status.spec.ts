import { describe, expect, it } from 'vitest';
import { normalizeTaskStatus } from '../../src/domain/services/task-status';
import { TASK_STATUS } from '../../src/shared/constant/strings';
import { isRestError } from '../../src/shared/helpers/rest-error';

describe('task-status service', () => {
  it('positive: normalizes a valid status label', () => {
    expect(normalizeTaskStatus('pending')).toBe(TASK_STATUS.PENDING);
    expect(normalizeTaskStatus('IN-PROGRESS')).toBe(TASK_STATUS.IN_PROGRESS);
  });

  it('negative: rejects a value outside the enum', () => {
    try {
      normalizeTaskStatus('archived');
      expect.fail('expected throw');
    } catch (err) {
      expect(isRestError(err)).toBe(true);
    }
  });

  it('negative: rejects an empty string', () => {
    try {
      normalizeTaskStatus('   ');
      expect.fail('expected throw');
    } catch (err) {
      expect(isRestError(err)).toBe(true);
    }
  });

  it('negative: rejects null/undefined without TypeError', () => {
    expect(() => normalizeTaskStatus(null)).toThrow();
    expect(() => normalizeTaskStatus(undefined)).toThrow();
    try {
      normalizeTaskStatus(undefined);
    } catch (err) {
      expect(err instanceof TypeError).toBe(false);
      expect(isRestError(err)).toBe(true);
    }
  });
});
