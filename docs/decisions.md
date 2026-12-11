# Design decisions

Short records of the choices that shaped the code: the context, the decision, and what it costs.

## 1. Seats are taken with one conditional UPDATE

**Context.** Two people can press Book on the last seat at the same moment. Reading the seat count, checking it in code and then writing it back lets both requests read "1 seat left" and both succeed.

**Decision.** `PrismaBookingRepository.reserve` runs, inside a transaction:

```sql
UPDATE "Event" SET "seatsAvailable" = "seatsAvailable" - $tickets
WHERE id = $id AND "startsAt" > $now AND "seatsAvailable" >= $tickets
```

PostgreSQL locks the row and re-checks the `WHERE` clause, so the second request sees the new count and updates nothing. If no row changed, the booking is refused; if one did, the booking row is inserted in the same transaction. Cancelling works the same way: `UPDATE booking SET status = 'CANCELLED' WHERE id = $id AND status = 'CONFIRMED'`, so a double click returns the seats once.

**Proof.** `test/bookings.spec.ts` fires 20 bookings at once for 5 seats and checks exactly 5 succeed, and sends the same cancel twice at once.

**Cost.** None noticeable; no extra locks or retries.

## 2. The database decides, the service explains

**Context.** At first `BookingService.book` checked the rules in code and then called `reserve`. Mutation testing (decision 5) showed that deleting the code check changed no test result: the database condition already enforces every rule.

**Decision.** `book` calls `reserve` first. Only when it is refused does it read the event to explain why (`Event not found`, `EVENT_STARTED`, `NOT_ENOUGH_SEATS`). There is one source of truth for the rules, and one query fewer for every successful booking.

## 3. Services depend on interfaces, not on Prisma

**Context.** The business rules should be testable without a database, and the database code should be replaceable.

**Decision.** `EventService` and `BookingService` depend on `EventRepository` and `BookingRepository` interfaces (ports). `Prisma*Repository` classes are the adapters. `createApp()` wires everything and takes its dependencies (database, config, clock) as arguments.

**Result.** Unit tests use in-memory repositories and run in milliseconds; integration tests use the real database through HTTP. Both run in CI.

## 4. Time is injected

**Context.** "Cannot book a started event" and "cannot cancel after the start" depend on the current time, which makes tests flaky if they use the real clock.

**Decision.** Everything that needs "now" takes a `Clock`. Tests use `FakeClock` and move time forward explicitly, for example `clock.set('2027-02-01T19:00:00Z')`.

## 5. Mutation testing checks the tests themselves

**Context.** Coverage only says code ran, not that a test would notice if it were wrong.

**Decision.** Stryker mutates the two services (flips conditions, empties strings, removes calls) and checks a test fails each time. The first run scored 61%; the missing tests were added and the redundant check from decision 2 was removed. The score is now 97.5%.

The 3 surviving mutants in `event.service.ts` are equivalent: they change code paths that cannot happen (for example `if (changes.startsAt)` becoming `if (true)` still never throws, because `undefined <= now` is false).

## 6. One error format

Every error is `{ "error": { "code", "message", "details"? } }`. `code` is stable for programs (`NOT_ENOUGH_SEATS`), `message` is written for people, `details` lists field errors. The frontend shows the message as-is and puts field errors next to the right input.

## 7. Folders by feature

`auth/`, `events/`, `bookings/`, `admin/` each hold their routes, service, repository, schema and DTOs, on both backend and frontend. A change to booking rules touches one folder.
