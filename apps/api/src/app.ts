import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { HealthResponse } from '@learn/shared';
import { errorHandler, notFound } from './lib/errors.js';
import { logger } from './lib/logger.js';

export type AppDeps = {
  webOrigin: string;
  /** Renvoie true si la base répond. */
  checkDatabase: () => Promise<boolean>;
  version: string;
};

export function createApp(deps: AppDeps) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: deps.webOrigin, credentials: true }));
  app.use(express.json({ limit: '100kb' }));

  const api = express.Router();

  api.get('/health', async (_req, res) => {
    const databaseUp = await deps.checkDatabase().catch(() => false);
    const body: HealthResponse = {
      status: databaseUp ? 'ok' : 'degraded',
      database: databaseUp ? 'up' : 'down',
      version: deps.version,
    };
    res.status(databaseUp ? 200 : 503).json(body);
  });

  app.use('/api/v1', api);
  app.use(notFound);
  app.use(errorHandler(logger));

  return app;
}
