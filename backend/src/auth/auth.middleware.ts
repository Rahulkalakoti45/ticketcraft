import type { Request, RequestHandler } from 'express';
import { forbidden, unauthorized } from '../shared/errors';
import type { AuthUser, TokenService } from './token';

export function requireAuth(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    const user = scheme === 'Bearer' && token ? tokens.verify(token) : null;
    if (!user) throw unauthorized();
    req.user = user;
    next();
  };
}

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'ADMIN') throw forbidden('Only admins can do this');
  next();
};

/** The authenticated user; only call after requireAuth. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw unauthorized();
  return req.user;
}
