import { describe, expect, it } from 'vitest';
import TaskUseCase from '../../src/domain/usecases/task.usecase';
import { TASK_STATUS } from '../../src/shared/constant/strings';
import { isRestError } from '../../src/shared/helpers/rest-error';
import { TaskRepositoryFake } from '../fakes/task.repository.fake';

const actorA = { id: 'user-a', email: 'a@test.com', name: 'A' };
const actorB = { id: 'user-b', email: 'b@test.com', name: 'B' };

describe('task.usecase', () => {
  it('positive: create then list returns the entity and update bumps updated_at', async () => {
    const repo = new TaskRepositoryFake();
    const usecase = new TaskUseCase(repo);
    const created = await usecase.Create(actorA, { title: 'Ship it' });
    expect(created.title).toBe('Ship it');
    expect(created.status).toBe(TASK_STATUS.PENDING);

    const listed = await usecase.List(actorA, {
      page: 1,
      limit: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    });
    expect(listed.data).toHaveLength(1);
    expect(listed.meta.total).toBe(1);

    const before = listed.data[0]!.updated_at;
    await new Promise((r) => setTimeout(r, 5));
    const updated = await usecase.Update(actorA, created.id, { title: 'Ship it now' });
    expect(updated.title).toBe('Ship it now');
    expect(updated.updated_at >= before).toBe(true);
  });

  it('negative: rejects cross-user access even when the handler is bypassed', async () => {
    const repo = new TaskRepositoryFake();
    const usecase = new TaskUseCase(repo);
    const created = await usecase.Create(actorA, { title: 'Private' });
    try {
      await usecase.GetById(actorB, created.id);
      expect.fail('expected throw');
    } catch (err) {
      expect(isRestError(err)).toBe(true);
      expect((err as { code: number }).code).toBe(404);
    }
  });

  it('negative: rejects update on a soft-deleted task', async () => {
    const repo = new TaskRepositoryFake();
    const usecase = new TaskUseCase(repo);
    const created = await usecase.Create(actorA, { title: 'Gone' });
    await usecase.Delete(actorA, created.id);
    try {
      await usecase.Update(actorA, created.id, { title: 'Back' });
      expect.fail('expected throw');
    } catch (err) {
      expect(isRestError(err)).toBe(true);
      expect((err as { code: number }).code).toBe(404);
    }
  });

  it('negative: page out of range returns empty data with consistent meta', async () => {
    const repo = new TaskRepositoryFake();
    const usecase = new TaskUseCase(repo);
    await usecase.Create(actorA, { title: 'One' });
    const page = await usecase.List(actorA, {
      page: 99,
      limit: 10,
      sort_by: 'created_at',
      sort_order: 'desc',
    });
    expect(page.data).toEqual([]);
    expect(page.meta.total).toBe(1);
    expect(page.meta.page).toBe(99);
    expect(page.meta.total_pages).toBe(1);
  });
});
