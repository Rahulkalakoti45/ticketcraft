import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createApp } from './app';
import { loadConfig } from './config';

const prisma = new PrismaClient();
const app = createApp({ prisma, config: loadConfig() });
const port = Number(process.env.PORT ?? 4000);

app.listen(port, () => {
  console.log(`TicketCraft API listening on http://localhost:${port}`);
});
