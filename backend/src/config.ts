export interface AppConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  /** Allowed browser origins; '*' allows any. Set CORS_ORIGIN as a comma-separated list. */
  corsOrigins: string | string[];
  /** Folder with the built web app to serve, if this server should host it too. */
  staticDir?: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const jwtSecret = env.JWT_SECRET;
  if (!jwtSecret) throw new Error('JWT_SECRET must be set');
  return {
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '1d',
    bcryptRounds: Number(env.BCRYPT_ROUNDS ?? 10),
    corsOrigins: parseOrigins(env.CORS_ORIGIN),
    staticDir: env.STATIC_DIR || undefined,
  };
}

function parseOrigins(value: string | undefined): string | string[] {
  if (!value || value.trim() === '*') return '*';
  return value.split(',').map((o) => o.trim()).filter(Boolean);
}
