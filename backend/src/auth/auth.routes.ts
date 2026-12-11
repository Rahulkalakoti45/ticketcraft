import { Router } from 'express';
import type { AuthService } from './auth.service';
import { loginSchema, registerSchema } from './auth.schema';

export function authRoutes(auth: AuthService) {
  const router = Router();

  router.post('/register', async (req, res) => {
    const result = await auth.register(registerSchema.parse(req.body));
    res.status(201).json(result);
  });

  router.post('/login', async (req, res) => {
    const result = await auth.login(loginSchema.parse(req.body));
    res.json(result);
  });

  return router;
}
