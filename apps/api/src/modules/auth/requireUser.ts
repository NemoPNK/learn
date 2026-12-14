import type { RequestHandler } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { AppError } from '../../lib/errors.js';
import type { Auth } from './auth.js';

export type SessionUser = { id: string; name: string; email: string };

declare module 'express-serve-static-core' {
  interface Locals {
    user: SessionUser;
  }
}

/** Refuse la requête sans session valide ; sinon expose l'utilisateur dans res.locals.user. */
export function requireUser(auth: Auth): RequestHandler {
  return async (req, res, next) => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session) {
      next(new AppError('UNAUTHENTICATED', 'Connecte-toi pour continuer.', 401));
      return;
    }
    res.locals.user = { id: session.user.id, name: session.user.name, email: session.user.email };
    next();
  };
}
