import { expect, test, type Page } from '@playwright/test';

const ADMIN = { email: 'admin@ticketcraft.dev', password: 'Admin@12345' }; // from prisma/seed.ts

async function logIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: /find your next/i })).toBeVisible();
}

test('an admin creates an event, a new user books and cancels it', async ({ page }) => {
  const code = `E2E-${Date.now()}`;
  const eventName = `Playwright Live ${code}`;

  // Admin creates an event with 3 seats.
  await logIn(page, ADMIN.email, ADMIN.password);
  await page.getByRole('link', { name: 'Admin' }).click();
  await page.getByRole('button', { name: /new event/i }).click();
  await page.getByLabel('Code', { exact: true }).fill(code);
  await page.getByLabel('Name', { exact: true }).fill(eventName);
  await page.getByLabel('Venue').fill('Test Hall, Pune');
  await page.getByLabel('Category').selectOption('THEATRE');
  await page.getByLabel('Date and time').fill('2030-06-01T19:00');
  await page.getByLabel('Ticket price (₹)').fill('500');
  await page.getByLabel('Seats', { exact: true }).fill('3');
  await page.getByRole('button', { name: 'Create event' }).click();
  await expect(page.getByRole('row').filter({ hasText: eventName })).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();

  // A new user registers.
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Playwright Fan');
  await page.getByLabel('Email').fill(`fan-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Create account' }).click();

  // They search for the event and book 2 of the 3 seats.
  await page.getByLabel('Search events').fill(code);
  const card = page.getByRole('article').filter({ hasText: eventName });
  await expect(card.getByText('Only 3 seats left')).toBeVisible();
  await card.getByRole('button', { name: 'Book' }).click();
  await page.getByRole('button', { name: 'Add a ticket' }).click();
  await expect(page.getByTestId('booking-total')).toHaveText('₹1,000');
  await page.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Booked 2 tickets' })).toBeVisible();
  await expect(card.getByText('Only 1 seat left')).toBeVisible();

  // The booking appears in My bookings and can be cancelled.
  await page.getByRole('link', { name: /bookings/i }).click();
  const ticket = page.getByRole('article').filter({ hasText: eventName });
  await expect(ticket.getByText('2 tickets')).toBeVisible();
  await ticket.getByRole('button', { name: /cancel booking/i }).click();
  await page.getByRole('button', { name: 'Yes, cancel' }).click();
  await page.getByRole('tab', { name: /cancelled/i }).click();
  await expect(page.getByRole('article').filter({ hasText: eventName }).getByText('Cancelled')).toBeVisible();

  // The seats are back on sale.
  await page.getByRole('link', { name: 'Events' }).click();
  await page.getByLabel('Search events').fill(code);
  await expect(page.getByRole('article').filter({ hasText: eventName }).getByText('Only 3 seats left')).toBeVisible();

  // Clean up: with no confirmed bookings left, the admin can delete the event.
  await page.getByRole('button', { name: 'Log out' }).click();
  await logIn(page, ADMIN.email, ADMIN.password);
  await page.getByRole('link', { name: 'Admin' }).click();
  await page.getByRole('button', { name: `Delete ${eventName}` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('row').filter({ hasText: eventName })).toHaveCount(0);
});

test('a sold-out event cannot be booked', async ({ page }) => {
  await logIn(page, ADMIN.email, ADMIN.password);
  await page.getByLabel('Search events').fill('IPL-FINAL');
  const card = page.getByRole('article').filter({ hasText: 'T20 League Final' });
  await expect(card.getByRole('button', { name: 'Sold out' })).toBeDisabled();
});
