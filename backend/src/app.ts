import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import type { PrismaClient } from '@prisma/client';
import type { AppConfig } from './config';
import { type Clock, systemClock } from './shared/clock';
import { errorHandler, notFoundHandler } from './shared/errorHandler';
import { TokenService } from './auth/token';
import { AuthService } from './auth/auth.service';
import { authRoutes } from './auth/auth.routes';
import { requireAuth } from './auth/auth.middleware';
import { PrismaEventRepository } from './events/event.repository';
import { EventService } from './events/event.service';
import { eventRoutes } from './events/event.routes';
import { PrismaBookingRepository } from './bookings/booking.repository';
import { BookingService } from './bookings/booking.service';
import { bookingRoutes, eventBookingRoutes } from './bookings/booking.routes';
import { StatsService } from './admin/stats.service';
import { adminRoutes } from './admin/admin.routes';
import { openApiDocument } from './docs/openapi';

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
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: clock.now().toISOString() });
  });

  const tokens = new TokenService(config.jwtSecret, config.jwtExpiresIn);
  const auth = new AuthService(prisma, tokens, config.bcryptRounds);

  const eventRepository = new PrismaEventRepository(prisma);
  const events = new EventService(eventRepository, clock);
  const bookings = new BookingService(new PrismaBookingRepository(prisma), eventRepository, clock);
  const authenticated = requireAuth(tokens);

  app.use('/api/auth', authRoutes(auth));
  app.use('/api/events', authenticated, eventBookingRoutes(bookings), eventRoutes(events));
  app.use('/api/bookings', authenticated, bookingRoutes(bookings));
  app.use('/api/admin', authenticated, adminRoutes(new StatsService(prisma, clock)));

  if (config.staticDir) serveWebApp(app, config.staticDir);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

/** Serves the built React app; any non-API path gets index.html so client-side routes work. */
function serveWebApp(app: express.Express, dir: string) {
  app.use(express.static(dir, { index: false, maxAge: '1h' }));
  app.get(/^\/(?!api(\/|$)).*/, (_req, res) => {
    res.sendFile(path.resolve(dir, 'index.html'));
  });
}
