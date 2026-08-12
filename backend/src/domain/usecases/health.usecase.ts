import { HealthPort } from '../ports/health.port';
import { HealthRepositoryDatabase } from '../ports/repository/health.repository';

export class HealthUseCase implements HealthPort {
  constructor(private readonly db: HealthRepositoryDatabase) {}

  async Check(): Promise<{ status: 'ok' | 'degraded'; database: boolean }> {
    const database = await this.db.Ping();
    return {
      status: database ? 'ok' : 'degraded',
      database,
    };
  }
}

export default HealthUseCase;
