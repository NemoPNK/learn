import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../lib/env.js';
import { trustedOrigins } from './auth.js';

const env = loadEnv({
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  NODE_ENV: 'production',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  VERCEL_PROJECT_PRODUCTION_URL: 'learn.vercel.app',
  VERCEL_URL: 'learn-abc123.vercel.app',
});

describe('trustedOrigins', () => {
  it('accepte le domaine de production et celui du déploiement', () => {
    const origins = trustedOrigins(env);
    expect(origins).toContain('https://learn.vercel.app');
    expect(origins).toContain('https://learn-abc123.vercel.app');
  });

  it('accepte le domaine de la requête elle-même (même origine)', () => {
    const request = new Request('https://autre-alias.vercel.app/api/v1/auth/sign-up/email', {
      headers: { host: 'autre-alias.vercel.app' },
    });
    expect(trustedOrigins(env, request)).toContain('https://autre-alias.vercel.app');
  });

  it('n’ajoute aucun autre site', () => {
    expect(trustedOrigins(env)).not.toContain('https://pirate.example');
  });
});
