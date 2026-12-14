import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { username } from 'better-auth/plugins';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { Env } from '../../lib/env.js';

export function createAuth(prisma: PrismaClient, env: Env) {
  return betterAuth({
    appName: 'Learn',
    baseURL: env.API_URL,
    basePath: '/api/v1/auth',
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.WEB_ORIGIN],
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
      max: 30,
      customRules: {
        '/sign-in/username': { window: 60, max: 5 },
        '/sign-up/email': { window: 60, max: 3 },
      },
    },
    advanced: {
      useSecureCookies: env.NODE_ENV === 'production',
      defaultCookieAttributes: { sameSite: 'lax', httpOnly: true },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
