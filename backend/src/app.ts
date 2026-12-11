import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { PrismaClient } from '@prisma/client';
import type { AppConfig } from './config';
import { type Clock, systemClock } from './shared/clock';
import { errorHandler, notFoundHandler } from './shared/errorHandler';
import { TokenService } from './auth/token';
import { AuthService } from './auth/auth.service';
import { authRoutes } from './auth/auth.routes';

export interface AppDependencies {
  prisma: PrismaClient;
  config: AppConfig;
  clock?: Clock;
}

/**
 * Builds the Express app from its dependencies.
 * Nothing here reads globals, so tests can pass a test database and a fake clock.
 */
export function createApp({ prisma, config, clock = systemClock }: AppDependencies) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: clock.now().toISOString() });
  });

  const tokens = new TokenService(config.jwtSecret, config.jwtExpiresIn);
  const auth = new AuthService(prisma, tokens, config.bcryptRounds);

  app.use('/api/auth', authRoutes(auth));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
