import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { username } from 'better-auth/plugins';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { Env } from '../../lib/env.js';

/**
 * Origines autorisées à appeler l'authentification. Front et API partagent le même domaine :
 * on accepte l'origine configurée, les domaines Vercel du déploiement, et le domaine
 * de la requête elle-même (même origine). Un autre site reste refusé.
 */
export function trustedOrigins(env: Env, request?: Request): string[] {
  const origins = [env.WEB_ORIGIN];
  for (const host of [env.VERCEL_URL, env.VERCEL_BRANCH_URL]) {
    if (host) origins.push(`https://${host}`);
  }
  const host = request?.headers.get('x-forwarded-host') ?? request?.headers.get('host');
  if (host) origins.push(`${env.NODE_ENV === 'production' ? 'https' : 'http'}://${host}`);
  return origins;
}

export function createAuth(prisma: PrismaClient, env: Env) {
  return betterAuth({
    appName: 'Learn',
    baseURL: env.API_URL,
    basePath: '/api/v1/auth',
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: (request) => trustedOrigins(env, request),
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: true,
      // Une fois ton compte créé, mets ALLOW_SIGNUP=false en production.
      disableSignUp: !env.ALLOW_SIGNUP,
    },
    // Connexion par nom d'utilisateur + mot de passe, sans e-mail.
    plugins: [username({ minUsernameLength: 3, maxUsernameLength: 30 })],
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 jours : on révise surtout depuis son téléphone
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: env.NODE_ENV !== 'test',
      window: 60,
      max: 100,
      customRules: {
        // Lue à chaque navigation : ne pas la limiter, sinon l'appli se déconnecte toute seule.
        '/get-session': false,
        '/sign-in/username': { window: 60, max: 5 },
        '/sign-up/email': { window: 60, max: 3 },
      },
    },
    advanced: {
      // Vercel pose ces en-têtes avec l'IP du visiteur (et remplace toute valeur envoyée par le client).
      ipAddress: { ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'] },
      useSecureCookies: env.NODE_ENV === 'production',
      defaultCookieAttributes: { sameSite: 'lax', httpOnly: true },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
