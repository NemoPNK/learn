import { apiErrorSchema } from '@learn/shared';
import type { z } from 'zod';

const baseUrl: string = import.meta.env.VITE_API_URL ?? '/api/v1';

export class ApiRequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Appel typé à l'API : la réponse est validée par le schéma partagé. */
export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      credentials: 'include',
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiRequestError(
      'NETWORK',
      'Pas de réseau pour l’instant. Tes fiches enregistrées restent lisibles hors connexion.',
      0,
    );
  }
  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = apiErrorSchema.safeParse(data);
    if (parsed.success)
      throw new ApiRequestError(parsed.data.error.code, parsed.data.error.message, res.status);
    throw new ApiRequestError('UNKNOWN', 'Réponse inattendue du serveur.', res.status);
  }
  return schema.parse(data);
}
