import { AsyncLocalStorage } from 'async_hooks';

export interface LogContext {
  request_id: string;
  user?: string;
  user_id?: string;
  method?: string;
  path?: string;
}

const storage = new AsyncLocalStorage<LogContext>();

export function runWithLogContext<T>(context: LogContext, fn: () => T): T {
  return storage.run(context, fn);
}

export function getLogContext(): LogContext | undefined {
  return storage.getStore();
}

export function enrichLogContext(patch: Partial<LogContext>): void {
  const current = storage.getStore();
  if (!current) return;
  Object.assign(current, patch);
}

export function getRequestId(): string | undefined {
  return storage.getStore()?.request_id;
}
