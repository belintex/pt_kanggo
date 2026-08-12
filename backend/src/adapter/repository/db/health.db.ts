import { HealthRepositoryDatabase } from '../../../domain/ports/repository/health.repository';
import { pingDatabase } from '../../../infrastructure/database/client';

export class HealthDB implements HealthRepositoryDatabase {
  async Ping(): Promise<boolean> {
    return pingDatabase();
  }
}

export default HealthDB;
