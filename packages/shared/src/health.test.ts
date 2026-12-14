import { describe, expect, it } from 'vitest';
import { apiErrorSchema, healthResponseSchema } from './index.js';

describe('schémas partagés', () => {
  it('accepte une réponse de santé valide', () => {
    expect(healthResponseSchema.parse({ status: 'ok', database: 'up', version: '0.0.0' })).toEqual({
      status: 'ok',
      database: 'up',
      version: '0.0.0',
    });
  });

  it('refuse un statut inconnu', () => {
    expect(
      healthResponseSchema.safeParse({ status: 'ko', database: 'up', version: '1' }).success,
    ).toBe(false);
  });

  it('valide le format d’erreur', () => {
    expect(apiErrorSchema.safeParse({ error: { code: 'X', message: 'Y' } }).success).toBe(true);
  });
});
