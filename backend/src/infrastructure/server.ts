import express, { Express } from 'express';
import { Server } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { HTTP_STATUS } from '../shared/common/response';
import { ERROR_CODES } from '../shared/constant/strings';
import { errorMiddleware, restError } from '../shared/helpers/rest-error';
import { config } from './config';
import { closeDatabase } from './database/client';
import { contextMiddleware, log, loggerMiddleware } from './logger';
import { restMiddleware } from './middleware/rest';
import { openApiDocument } from './openapi';
import { RegisterRoutes, RouteDeps } from './rest';

export function createServer(deps: RouteDeps = {}): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  const allowAll = config.CORS_ORIGIN.length === 1 && config.CORS_ORIGIN[0] === '*';
  const corsOrigin = allowAll ? (config.CORS_CREDENTIALS ? true : '*') : config.CORS_ORIGIN;

  app.use(
    cors({
      origin: corsOrigin,
      credentials: config.CORS_CREDENTIALS,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Accept',
        'Accept-Language',
        'X-Request-ID',
      ],
      exposedHeaders: ['X-Request-ID'],
    }),
  );
  app.use(helmet({ crossOriginResourcePolicy: false, contentSecurityPolicy: false }));

  // Context + response envelope before body parsers so JSON parse errors can
  // still be shaped through `res.rest`.
  app.use(contextMiddleware());
  app.use(restMiddleware);

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ limit: '1mb', extended: true }));

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    const maybe = err as { status?: number; type?: string; body?: unknown };
    if (
      err instanceof SyntaxError ||
      maybe?.type === 'entity.parse.failed' ||
      (typeof maybe?.status === 'number' && maybe.status === 400 && 'body' in maybe)
    ) {
      return res.rest.error(
        restError(HTTP_STATUS.BAD_REQUEST, 'COMMON.BAD_REQUEST', ERROR_CODES.VALIDATION_ERROR),
      );
    }
    return next(err);
  });

  app.use(loggerMiddleware());

  app.use(
    '/docs',
    swaggerUi.serve,
    swaggerUi.setup(openApiDocument, {
      swaggerOptions: {
        persistAuthorization: true,
        requestInterceptor: (req: { headers?: Record<string, string> }) => {
          if (!req.headers) req.headers = {};
          const current =
            req.headers['Accept-Language'] ?? req.headers['accept-language'] ?? '';
          if (current !== 'en' && current !== 'id') {
            req.headers['Accept-Language'] = 'en';
            delete req.headers['accept-language'];
          }
          return req;
        },
      },
    }),
  );
  app.get('/openapi.json', (_req, res) => res.json(openApiDocument));

  const { router } = RegisterRoutes(deps);
  app.use('/', router);

  app.use((req, res) => {
    res.rest.error(
      restError(HTTP_STATUS.NOT_FOUND, 'COMMON.ROUTE_NOT_FOUND', ERROR_CODES.NOT_FOUND, {
        path: req.originalUrl,
      }),
    );
  });
  app.use(errorMiddleware);

  return app;
}

export async function startServer(port?: number): Promise<Server> {
  const app = createServer();
  const listenPort = port ?? config.PORT;

  const server = await new Promise<Server>((resolve) => {
    const instance = app.listen(listenPort, () => resolve(instance));
  });

  log.info({ port: listenPort, env: config.NODE_ENV }, 'server listening');
  registerShutdownHooks(server);

  return server;
}

function registerShutdownHooks(server: Server): void {
  let shuttingDown = false;

  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    log.info({ signal }, 'shutting down');

    server.close();
    try {
      await closeDatabase();
    } catch (err) {
      log.error({ err }, 'error during shutdown');
    }
    process.exit(0);
  };

  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));
}

export default { createServer, startServer };
