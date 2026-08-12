import { log } from './infrastructure/logger';
import { startServer } from './infrastructure/server';

function toError(reason: unknown): Error {
  if (reason instanceof Error) return reason;
  if (typeof reason === 'string') return new Error(reason);
  try {
    return new Error(JSON.stringify(reason));
  } catch {
    return new Error(String(reason));
  }
}

process.on('uncaughtException', (err) => {
  log.fatal({ err, kind: 'uncaughtException' }, err.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  const err = toError(reason);
  log.error({ err, kind: 'unhandledRejection' }, err.message);
});

startServer().catch((err) => {
  log.fatal({ err }, 'failed to start server');
  process.exit(1);
});
