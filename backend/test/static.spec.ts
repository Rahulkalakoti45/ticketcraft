import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { createApp } from '../src/app';
import { loadConfig } from '../src/config';
import { prisma } from './helpers';

/** In production one server hosts the API and the built web app. */
function appServingWebsite() {
  const dir = mkdtempSync(join(tmpdir(), 'ticketcraft-web-'));
  writeFileSync(join(dir, 'index.html'), '<!doctype html><title>TicketCraft</title>');
  writeFileSync(join(dir, 'app.js'), 'console.log(1)');
  return request(createApp({ prisma, config: { ...loadConfig(), staticDir: dir } }));
}

describe('serving the web app', () => {
  it('serves index.html at the root', async () => {
    const res = await appServingWebsite().get('/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>TicketCraft</title>');
  });

  it('serves built files', async () => {
    const res = await appServingWebsite().get('/app.js');

    expect(res.status).toBe(200);
    expect(res.text).toBe('console.log(1)');
  });

  it('answers app routes like /bookings with index.html so React Router can take over', async () => {
    const res = await appServingWebsite().get('/bookings');

    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>TicketCraft</title>');
  });

  it('still answers unknown API routes with a JSON 404', async () => {
    const res = await appServingWebsite().get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('serves nothing extra when no web app is configured', async () => {
    const res = await request(createApp({ prisma, config: loadConfig() })).get('/');

    expect(res.status).toBe(404);
  });
});
