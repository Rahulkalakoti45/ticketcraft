import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';

export interface AuthUser {
  id: string;
  role: Role;
}

export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(user: AuthUser): string {
    return jwt.sign({ role: user.role }, this.secret, {
      subject: user.id,
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  /** Returns the user in the token, or null if the token is invalid or expired. */
  verify(token: string): AuthUser | null {
    try {
      const payload = jwt.verify(token, this.secret) as jwt.JwtPayload;
      if (!payload.sub || (payload.role !== 'USER' && payload.role !== 'ADMIN')) return null;
      return { id: payload.sub, role: payload.role };
    } catch {
      return null;
    }
  }
}
