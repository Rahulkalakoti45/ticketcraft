import type { PrismaClient } from '@prisma/client';
import type { Clock } from '../shared/clock';

export interface EventStats {
  id: string;
  code: string;
  name: string;
  startsAt: string;
  seatsAvailable: number;
  ticketsSold: number;
  revenue: number;
}

export interface SalesStats {
  totals: {
    events: number;
    upcomingEvents: number;
    ticketsSold: number;
    revenue: number;
    seatsAvailable: number;
  };
  events: EventStats[];
}

/** Read-only sales figures for the admin dashboard. Only confirmed bookings count. */
export class StatsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly clock: Clock,
  ) {}

  async sales(): Promise<SalesStats> {
    const [events, sales] = await Promise.all([
      this.prisma.event.findMany({ orderBy: [{ startsAt: 'asc' }, { createdAt: 'asc' }] }),
      this.prisma.booking.groupBy({
        by: ['eventId'],
        where: { status: 'CONFIRMED' },
        _sum: { tickets: true, totalPrice: true },
      }),
    ]);
    const salesByEvent = new Map(sales.map((s) => [s.eventId, s._sum]));
    const now = this.clock.now();

    const rows: EventStats[] = events.map((e) => {
      const sold = salesByEvent.get(e.id);
      return {
        id: e.id,
        code: e.code,
        name: e.name,
        startsAt: e.startsAt.toISOString(),
        seatsAvailable: e.seatsAvailable,
        ticketsSold: sold?.tickets ?? 0,
        revenue: sold?.totalPrice?.toNumber() ?? 0,
      };
    });

    const sum = (pick: (r: EventStats) => number) => rows.reduce((t, r) => t + pick(r), 0);
    return {
      totals: {
        events: rows.length,
        upcomingEvents: events.filter((e) => e.startsAt > now).length,
        ticketsSold: sum((r) => r.ticketsSold),
        revenue: Math.round(sum((r) => r.revenue) * 100) / 100,
        seatsAvailable: sum((r) => r.seatsAvailable),
      },
      events: rows,
    };
  }
}
