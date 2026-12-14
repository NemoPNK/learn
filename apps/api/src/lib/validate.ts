import type { z } from 'zod';
import { AppError } from './errors.js';

/** Valide une entrée ; message neutre pour le client. */
export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError('INVALID_INPUT', 'Les données envoyées ne sont pas valides.', 400);
  }
  return result.data;
}
