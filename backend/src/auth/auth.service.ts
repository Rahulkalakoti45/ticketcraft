import type { PrismaClient, User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { conflict, unauthorized } from '../shared/errors';
import type { LoginInput, RegisterInput } from './auth.schema';
import type { TokenService } from './token';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: User['role'];
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

const toPublicUser = ({ id, name, email, role }: User): PublicUser => ({ id, name, email, role });

export class AuthService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly tokens: TokenService,
    private readonly bcryptRounds: number,
  ) {}

  /** Everyone who registers is a USER; admins are created by the seed script. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw conflict('EMAIL_TAKEN', 'An account with this email already exists');

    const passwordHash = await bcrypt.hash(input.password, this.bcryptRounds);
    const user = await this.prisma.user.create({
      data: { name: input.name, email: input.email, passwordHash },
    });
    return this.authenticated(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const valid = user && (await bcrypt.compare(input.password, user.passwordHash));
    // Same message for both cases so attackers cannot discover registered emails.
    if (!user || !valid) throw unauthorized('Email or password is incorrect');
    return this.authenticated(user);
  }

  private authenticated(user: User): AuthResult {
    return { user: toPublicUser(user), token: this.tokens.sign(user) };
  }
}
