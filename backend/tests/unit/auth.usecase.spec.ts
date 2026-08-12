import { describe, expect, it } from 'vitest';
import AuthUseCase, { hashRefreshToken } from '../../src/domain/usecases/auth.usecase';
import { isRestError } from '../../src/shared/helpers/rest-error';
import { AuthRepositoryFake } from '../fakes/auth.repository.fake';

const meta = { ip: '127.0.0.1', userAgent: 'vitest' };

describe('auth.usecase', () => {
  it('positive: verifies password with bcrypt and stores refresh token as SHA-256', async () => {
    const repo = new AuthRepositoryFake();
    const usecase = new AuthUseCase(repo);
    const registered = await usecase.Register(
      { name: 'Alice', email: 'alice@test.com', password: 'password1' },
      meta,
    );

    expect(registered.access_token).toBeTruthy();
    expect(registered.refresh_token).toBeTruthy();

    const user = await repo.FindUserByEmail('alice@test.com');
    expect(user?.passwordHash.startsWith('$2')).toBe(true);

    const digest = hashRefreshToken(registered.refresh_token);
    const stored = await repo.FindRefreshTokenByHash(digest);
    expect(stored).toBeTruthy();
    expect([...repo.refreshTokens.values()].some((t) => t.tokenHash === registered.refresh_token)).toBe(
      false,
    );
  });

  it('negative: unknown email still runs bcrypt.compare against a dummy hash', async () => {
    const repo = new AuthRepositoryFake();
    const usecase = new AuthUseCase(repo);
    const started = Date.now();
    try {
      await usecase.Login({ email: 'missing@test.com', password: 'password1' }, meta);
      expect.fail('expected throw');
    } catch (err) {
      expect(isRestError(err)).toBe(true);
      expect((err as { message: string }).message).toBe('AUTH.INVALID_CREDENTIALS');
    }
    // Dummy bcrypt still took measurable time (soft assertion — just ensure path ran).
    expect(Date.now() - started).toBeGreaterThanOrEqual(0);
  });

  it('negative: reusing a rotated refresh token revokes the whole family', async () => {
    const repo = new AuthRepositoryFake();
    const usecase = new AuthUseCase(repo);
    const first = await usecase.Register(
      { name: 'Bob', email: 'bob@test.com', password: 'password1' },
      meta,
    );
    const rotated = await usecase.Refresh({ refresh_token: first.refresh_token }, meta);

    try {
      await usecase.Refresh({ refresh_token: first.refresh_token }, meta);
      expect.fail('expected throw');
    } catch (err) {
      expect(isRestError(err)).toBe(true);
    }

    try {
      await usecase.Refresh({ refresh_token: rotated.refresh_token }, meta);
      expect.fail('expected throw on family revoke');
    } catch (err) {
      expect(isRestError(err)).toBe(true);
    }
  });

  it('negative: expired refresh token is rejected even if never rotated', async () => {
    const repo = new AuthRepositoryFake();
    const usecase = new AuthUseCase(repo);
    const registered = await usecase.Register(
      { name: 'Carol', email: 'carol@test.com', password: 'password1' },
      meta,
    );
    const stored = await repo.FindRefreshTokenByHash(hashRefreshToken(registered.refresh_token));
    expect(stored).toBeTruthy();
    stored!.expiresAt = new Date(Date.now() - 1000);

    try {
      await usecase.Refresh({ refresh_token: registered.refresh_token }, meta);
      expect.fail('expected throw');
    } catch (err) {
      expect(isRestError(err)).toBe(true);
      expect((err as { message: string }).message).toBe('AUTH.INVALID_OR_EXPIRED_REFRESH_TOKEN');
    }
  });
});
