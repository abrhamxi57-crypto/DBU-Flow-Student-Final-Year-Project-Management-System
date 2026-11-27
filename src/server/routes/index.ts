import { Router } from 'express';
import { ensureDatabaseSeeded } from '../../db/seed.ts';
import { authRoutes } from './authRoutes.ts';
import { academicRoutes } from './academicRoutes.ts';
import { supervisionRoutes } from './supervisionRoutes.ts';
import { defenseAndAdminRoutes } from './defenseAndAdminRoutes.ts';

export const apiRouter = Router();

// Lazy idempotent database seed on first API call (no eager startup probe)
apiRouter.use(async (_req, res, next) => {
  try {
    await ensureDatabaseSeeded();
    return next();
  } catch (error) {
    console.error('Database initialization error:', error);
    return res.status(503).json({
      error: 'Database service is initializing. Please try again in a moment.',
    });
  }
});

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'meridian-capstone-api' });
});

apiRouter.use(authRoutes);
apiRouter.use(academicRoutes);
apiRouter.use(supervisionRoutes);
apiRouter.use(defenseAndAdminRoutes);
