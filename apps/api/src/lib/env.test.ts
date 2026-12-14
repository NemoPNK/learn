import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const base = { DATABASE_URL: 'postgresql://u:p@localhost:5432/db' };

describe('loadEnv', () => {
  it('utilise le domaine de production Vercel pour le front et l’API', () => {
    const env = loadEnv({ ...base, VERCEL_PROJECT_PRODUCTION_URL: 'learn.vercel.app' });
    expect(env.WEB_ORIGIN).toBe('https://learn.vercel.app');
    expect(env.API_URL).toBe('https://learn.vercel.app');
  });

  it('garde les valeurs explicites', () => {
    const env = loadEnv({
      ...base,
      VERCEL_PROJECT_PRODUCTION_URL: 'learn.vercel.app',
      WEB_ORIGIN: 'https://learn.example.fr',
    });
    expect(env.WEB_ORIGIN).toBe('https://learn.example.fr');
  });

  it('exige un secret long en production', () => {
    expect(() => loadEnv({ ...base, NODE_ENV: 'production', BETTER_AUTH_SECRET: 'court' })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });
});
