import type { AuthUser } from '../auth/token';

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth for authenticated requests. */
      user?: AuthUser;
    }
  }
}

export {};
