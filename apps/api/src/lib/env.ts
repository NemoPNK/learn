import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url(),
    WEB_ORIGIN: z.url().default('http://localhost:5173'),
    /** URL publique de l'API (sans /api/v1), utilisée par Better Auth. */
    API_URL: z.url().default('http://localhost:3000'),
    BETTER_AUTH_SECRET: z.string().min(1).default('dev-secret-a-changer'),
    /** Posées par Vercel : domaine du déploiement et de la branche (previews). */
    VERCEL_URL: z.string().optional(),
    VERCEL_BRANCH_URL: z.string().optional(),
    ALLOW_SIGNUP: z
      .enum(['true', 'false'])
      .default('true')
      .transform((v) => v === 'true'),
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.BETTER_AUTH_SECRET.length >= 32, {
    path: ['BETTER_AUTH_SECRET'],
    message: 'au moins 32 caractères en production',
  });

export type Env = z.infer<typeof envSchema>;

/** Lit et valide les variables d'environnement. Échoue au démarrage si une valeur manque. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  // Sur Vercel, front et API partagent le domaine de production : il sert de valeur par défaut.
  const vercelUrl = source.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${source.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined;
  const result = envSchema.safeParse({
    ...source,
    WEB_ORIGIN: source.WEB_ORIGIN || vercelUrl,
    API_URL: source.API_URL || vercelUrl,
  });
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Variables d'environnement invalides ou manquantes : ${fields}`);
  }
  return result.data;
}
