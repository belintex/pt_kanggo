export interface HealthPort {
  Check(): Promise<{ status: 'ok' | 'degraded'; database: boolean }>;
}
