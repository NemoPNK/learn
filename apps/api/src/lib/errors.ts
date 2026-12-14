import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiError } from '@learn/shared';
import type { Logger } from 'pino';

/** Erreur métier : son message est montré tel quel à l'utilisateur. */
export class AppError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError('NOT_FOUND', 'Ressource introuvable.', 404));
};

/** Dernier middleware : réponse neutre au client, détails dans les logs seulement. */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err: unknown, req, res, _next) => {
    if (err instanceof AppError) {
      const body: ApiError = { error: { code: err.code, message: err.message } };
      res.status(err.status).json(body);
      return;
    }
    logger.error({ err, method: req.method, path: req.path }, 'Erreur non gérée');
    const body: ApiError = {
      error: { code: 'INTERNAL_ERROR', message: 'Une erreur inattendue est survenue.' },
    };
    res.status(500).json(body);
  };
}
