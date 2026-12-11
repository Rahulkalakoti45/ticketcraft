# Assumptions and questions

The brief leaves some choices open. These are the questions I asked myself, and what I decided.
Each decision is covered by a test.

## Users and access

| Question | Decision | Why |
|---|---|---|
| Can someone register as an admin? | No. Every registration is a `USER`; any `role` in the request is ignored. Admins come from the seed script. | Letting clients pick their role would let anyone become an admin. |
| Are emails case-sensitive? | No. They are stored in lower case, so `Alice@x.com` and `alice@x.com` are the same account. | Users don't expect case to matter in emails. |
| Should login say whether the email or the password was wrong? | No. Both get `401 Email or password is incorrect`. | Otherwise the login form reveals which emails are registered. |
| Must users log in to see events? | Yes. The brief marks all event endpoints as protected. | Followed the brief. |

## Events

| Question | Decision | Why |
|---|---|---|
| Is `ROCK-1` the same code as `rock-1`? | Yes. Codes are trimmed and stored in upper case, then must be unique. | Codes are identifiers people type; case differences would cause confusion. |
| Can an event be created or moved into the past? | No, `400`. | A past event could never be booked. |
| Does `PUT` need every field? | No. It updates only the fields sent (a partial update). An event may keep its own code. | Simpler for the admin UI, and nothing in the brief needs a full replace. |
| What does "upcoming" mean? | `startsAt` is later than now. An event that starts this second is no longer upcoming. | Same rule as "cannot be booked once started". |
| Does search include past events? | No. Search only returns upcoming events, even with an old date range. | Search exists to find something to book. |
| Can an event with bookings be deleted? | Not while it has **confirmed** bookings (`409 EVENT_HAS_BOOKINGS`). Once every booking is cancelled it can be deleted. | Deleting it would silently take away tickets people paid for. |
| Price format? | A number ≥ 0 with at most two decimals, stored as `DECIMAL(10,2)`. Shown in rupees. | Floating-point money causes rounding errors. |

## Bookings

| Question | Decision | Why |
|---|---|---|
| Is `"2"` (a string) a valid ticket count? | No, `400`. Tickets must be a JSON whole number ≥ 1. | The brief says "whole number"; accepting strings hides client bugs. |
| Error code for too many tickets? | `409 NOT_ENOUGH_SEATS` with "Only N seats left" or "This event is sold out". A malformed count is `400`. | `400` = the request is wrong; `409` = the request is fine but conflicts with the current state. |
| Limit per booking? | The API allows any count up to the seats left. The UI caps one booking at 10. | The brief sets no limit; the cap is a UI nudge against one person buying everything. |
| What if two people book the last seats at the same time? | Only one succeeds. See decision 1 in [decisions.md](decisions.md). | Overselling is the worst bug a ticketing system can have. |
| Total price when the admin changes the price later? | The booking keeps the price at booking time. | The brief asks for the price "at the time of booking". |
| Who can cancel? | Only the person who booked (`403` otherwise), only before the event starts (`409 EVENT_STARTED`), only once (`409 ALREADY_CANCELLED`). | Straight from the brief. |
| Cancelled booking of an event that has since started? | `ALREADY_CANCELLED`, not `EVENT_STARTED`. | The more useful message: it is already done. |
