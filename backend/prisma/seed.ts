import 'dotenv/config';
import { PrismaClient, type Category } from '@prisma/client';
import bcrypt from 'bcryptjs';

/**
 * Demo data: one admin, one user and a spread of upcoming events.
 * Safe to run more than once: existing users and events are left untouched.
 */
const prisma = new PrismaClient();

/** A date `days` from today at `hour` o'clock India time (UTC+5:30). */
const daysFromNow = (days: number, hour = 19) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour - 5, -30, 0, 0);
  return d;
};

const events: Array<{
  code: string; name: string; venue: string; category: Category;
  days: number; hour?: number; price: number; seats: number;
}> = [
  { code: 'NEON-2027', name: 'Neon Nights Live', venue: 'Skyline Arena, Mumbai', category: 'CONCERT', days: 6, price: 1499, seats: 120 },
  { code: 'JAZZ-BLUE', name: 'Blue Note Jazz Evening', venue: 'The Blue Room, Pune', category: 'CONCERT', days: 12, price: 899, seats: 4 },
  { code: 'DEVCON-27', name: 'DevCon India 2027', venue: 'Expo Centre, Ahmedabad', category: 'CONFERENCE', days: 20, hour: 9, price: 2999, seats: 300 },
  { code: 'AI-SUMMIT', name: 'Applied AI Summit', venue: 'Tech Park Hall, Bengaluru', category: 'CONFERENCE', days: 34, hour: 10, price: 3499, seats: 150 },
  { code: 'IPL-FINAL', name: 'T20 League Final', venue: 'Narendra Modi Stadium, Ahmedabad', category: 'SPORTS', days: 9, hour: 14, price: 2499, seats: 0 },
  { code: 'CITY-RUN', name: 'City Half Marathon', venue: 'Marine Drive, Mumbai', category: 'SPORTS', days: 27, hour: 5, price: 499, seats: 800 },
  { code: 'HAMLET-27', name: 'Hamlet', venue: 'Royal Opera House, Mumbai', category: 'THEATRE', days: 15, price: 1199, seats: 60 },
  { code: 'IMPROV-NT', name: 'Improv Comedy Night', venue: 'The Laugh Store, Pune', category: 'THEATRE', days: 3, hour: 20, price: 599, seats: 35 },
];

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ticketcraft.dev' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@ticketcraft.dev',
      passwordHash: await bcrypt.hash('Admin@12345', 10),
      role: 'ADMIN',
    },
  });
  await prisma.user.upsert({
    where: { email: 'demo@ticketcraft.dev' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@ticketcraft.dev',
      passwordHash: await bcrypt.hash('Demo@12345', 10),
    },
  });

  for (const e of events) {
    const data = {
      name: e.name, venue: e.venue, category: e.category,
      startsAt: daysFromNow(e.days, e.hour), ticketPrice: e.price, seatsAvailable: e.seats,
    };
    // Create missing events only: the server re-runs this on every start,
    // and must never reset seats that customers have already booked.
    await prisma.event.upsert({ where: { code: e.code }, update: {}, create: { code: e.code, ...data } });
  }
  console.log(`Seeded ${events.length} events. Admin: ${admin.email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
