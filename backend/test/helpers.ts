import { PrismaClient, type Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app';
import { loadConfig } from '../src/config';
import type { Clock } from '../src/shared/clock';

export const prisma = new PrismaClient();

/** A clock tests can set to any moment. */
export class FakeClock implements Clock {
  constructor(private current = new Date('2027-01-01T10:00:00Z')) {}
  now() {
    return new Date(this.current);
  }
  set(iso: string) {
    this.current = new Date(iso);
  }
}

export function buildTestApp(clock = new FakeClock()) {
  const app = createApp({ prisma, config: loadConfig(), clock });
  return { app, clock, api: request(app) };
}

export async function resetDatabase() {
  await prisma.$executeRawUnsafe('TRUNCATE "Booking", "Event", "User" CASCADE');
}
