import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { toNodeHandler } from 'better-auth/node';
import type { HealthResponse } from '@learn/shared';
import type { PrismaClient } from './generated/prisma/client.js';
import { errorHandler, notFound } from './lib/errors.js';
import { logger } from './lib/logger.js';
import type { Auth } from './modules/auth/auth.js';
import { requireUser } from './modules/auth/requireUser.js';
import { createLearningService } from './modules/learning/learning.service.js';
import { learningRoutes } from './modules/learning/learning.routes.js';

export type AppDeps = {
  webOrigin: string;
  version: string;
  prisma: PrismaClient;
  auth: Auth;
  /** Renvoie true si la base répond. */
  checkDatabase: () => Promise<boolean>;
  rateLimit?: boolean;
};

export function createApp(deps: AppDeps) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: deps.webOrigin, credentials: true }));

  // Better Auth lit lui-même le corps : à monter avant express.json().
  app.all('/api/v1/auth/{*splat}', toNodeHandler(deps.auth));

  app.use(express.json({ limit: '100kb' }));
  if (deps.rateLimit !== false) {
    app.use(
      '/api/v1',
      rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }),
    );
  }

  app.get('/api/v1/health', async (_req, res) => {
    const databaseUp = await deps.checkDatabase().catch(() => false);
    const body: HealthResponse = {
      status: databaseUp ? 'ok' : 'degraded',
      database: databaseUp ? 'up' : 'down',
      version: deps.version,
    };
    res.status(databaseUp ? 200 : 503).json(body);
  });

  app.use(
    '/api/v1',
    requireUser(deps.auth),
    learningRoutes(createLearningService(deps.prisma), deps.prisma),
  );

  app.use(notFound);
  app.use(errorHandler(logger));

  return app;
}
