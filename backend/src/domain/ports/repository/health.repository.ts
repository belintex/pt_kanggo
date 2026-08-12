export interface HealthRepositoryDatabase {
  Ping(): Promise<boolean>;
}
