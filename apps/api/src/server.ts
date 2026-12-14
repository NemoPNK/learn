import { createApp } from './app.js';
import { loadEnv } from './lib/env.js';
import { logger } from './lib/logger.js';
import { createPrisma } from './lib/prisma.js';
import { createAuth } from './modules/auth/auth.js';

const env = loadEnv();
const prisma = createPrisma(env.DATABASE_URL);

const app = createApp({
  webOrigin: env.WEB_ORIGIN,
  version: process.env.npm_package_version ?? '0.0.0',
  prisma,
  auth: createAuth(prisma, env),
  checkDatabase: async () => {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  },
});

const server = app.listen(env.PORT, () => {
  logger.info(`API prête sur http://localhost:${env.PORT}/api/v1`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
