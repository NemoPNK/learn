import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { apiErrorSchema, healthResponseSchema } from '@learn/shared';
import { createApp } from './app.js';
import { loadEnv } from './lib/env.js';

const baseDeps = { webOrigin: 'http://localhost:5173', version: 'test' };

describe('GET /api/v1/health', () => {
  it('répond ok quand la base est joignable', async () => {
    const app = createApp({ ...baseDeps, checkDatabase: async () => true });
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(healthResponseSchema.parse(res.body)).toEqual({
      status: 'ok',
      database: 'up',
      version: 'test',
    });
  });

  it('répond 503 sans exposer l’erreur quand la base est injoignable', async () => {
    const app = createApp({
      ...baseDeps,
      checkDatabase: async () => {
        throw new Error('connexion refusée : mot de passe secret');
      },
    });
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(503);
    expect(res.body.database).toBe('down');
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });
});

describe('erreurs', () => {
  it('renvoie 404 au format unique pour une route inconnue', async () => {
    const app = createApp({ ...baseDeps, checkDatabase: async () => true });
    const res = await request(app).get('/api/v1/inexistant');
    expect(res.status).toBe(404);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('NOT_FOUND');
  });

  it('pose les en-têtes de sécurité et masque Express', async () => {
    const app = createApp({ ...baseDeps, checkDatabase: async () => true });
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});

describe('loadEnv', () => {
  it('refuse une configuration sans DATABASE_URL', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
  });

  it('applique les valeurs par défaut', () => {
    const env = loadEnv({ DATABASE_URL: 'postgresql://u:p@localhost:5432/db' });
    expect(env.PORT).toBe(3000);
  });
});
