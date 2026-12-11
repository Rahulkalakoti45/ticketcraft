import { test, type Page } from '@playwright/test';

/**
 * Captures the README screenshots from the running app.
 * Run with: npx playwright test --config screenshots.config.ts
 */
const OUT = '../docs/screenshots';
const DEMO = { email: 'demo@ticketcraft.dev', password: 'Demo@12345' };
const ADMIN = { email: 'admin@ticketcraft.dev', password: 'Admin@12345' };

async function logIn(page: Page, who: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(who.email);
  await page.getByLabel('Password').fill(who.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByRole('heading', { name: /find your next/i }).waitFor();
}

test('capture screenshots', async ({ page, request }) => {
  await page.goto('/login');
  await page.screenshot({ path: `${OUT}/01-login.png` });

  // Give the demo user a few bookings, one of them cancelled.
  const { token } = await (await request.post('http://localhost:4000/api/auth/login', { data: DEMO })).json();
  const headers = { Authorization: `Bearer ${token}` };
  const events = await (await request.get('http://localhost:4000/api/events', { headers })).json();
  const mine = await (await request.get('http://localhost:4000/api/bookings/me', { headers })).json();
  if (mine.length === 0) {
    const byCode = (c: string) => events.find((e: { code: string }) => e.code === c);
    await request.post(`http://localhost:4000/api/events/${byCode('NEON-2027').id}/book`, { headers, data: { tickets: 2 } });
    await request.post(`http://localhost:4000/api/events/${byCode('DEVCON-27').id}/book`, { headers, data: { tickets: 1 } });
    const hamlet = await (await request.post(`http://localhost:4000/api/events/${byCode('HAMLET-27').id}/book`, { headers, data: { tickets: 3 } })).json();
    await request.post(`http://localhost:4000/api/bookings/${hamlet.id}/cancel`, { headers });
  }

  await logIn(page, DEMO);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/02-events.png` });

  await page.getByRole('button', { name: /concert/i }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/03-filter-concerts.png` });

  await page.getByRole('article').filter({ hasText: 'Blue Note' }).getByRole('button', { name: 'Book' }).click();
  await page.getByRole('button', { name: 'Add a ticket' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/04-booking-dialog.png` });
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: /bookings/i }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/05-my-bookings.png` });

  await page.getByRole('button', { name: 'Log out' }).click();
  await logIn(page, ADMIN);
  await page.getByRole('link', { name: 'Admin' }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/06-admin-dashboard.png` });

  await page.getByRole('button', { name: /new event/i }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/07-admin-new-event.png` });
  await page.keyboard.press('Escape');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('link', { name: 'Events' }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/08-mobile.png` });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('http://localhost:4000/api/docs/');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/09-api-docs.png` });
});
