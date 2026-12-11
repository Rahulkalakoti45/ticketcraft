import { Router } from 'express';
import { requireAdmin } from '../auth/auth.middleware';
import type { StatsService } from './stats.service';

export function adminRoutes(stats: StatsService) {
  const router = Router();
  router.use(requireAdmin);

  router.get('/stats', async (_req, res) => {
    res.json(await stats.sales());
  });

  return router;
}
