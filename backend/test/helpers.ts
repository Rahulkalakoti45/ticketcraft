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

type Api = ReturnType<typeof request>;

let userCounter = 0;

/** Registers a fresh USER and returns their token and id. */
export async function registerUser(api: Api, name = 'User') {
  userCounter += 1;
  const res = await api.post('/api/auth/register').send({
    name,
    email: `user${userCounter}-${Date.now()}@example.com`,
    password: 'password123',
  });
  return { token: res.body.token as string, id: res.body.user.id as string };
}

/** Creates an ADMIN directly in the database (admins cannot self-register) and logs in. */
export async function loginAsAdmin(api: Api) {
  userCounter += 1;
  const email = `admin${userCounter}-${Date.now()}@example.com`;
  await prisma.user.create({
    data: {
      name: 'Admin',
      email,
      passwordHash: await bcrypt.hash('admin-pass', 4),
      role: 'ADMIN' as Role,
    },
  });
  const res = await api.post('/api/auth/login').send({ email, password: 'admin-pass' });
  return { token: res.body.token as string, id: res.body.user.id as string };
}

let eventCounter = 0;

/** A valid event body; override any field. Default date is after the FakeClock's "now". */
export function eventInput(overrides: Record<string, unknown> = {}) {
  eventCounter += 1;
  return {
    code: `EVT-${eventCounter}`,
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'CONCERT',
    startsAt: '2027-03-01T19:00:00.000Z',
    ticketPrice: 50,
    seatsAvailable: 100,
    ...overrides,
  };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
