import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../common/middlewares/auth.middleware';
import { requireDashboardAccess } from '../../common/middlewares/rbac.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { dashboardController } from './dashboard.controller';

const router = Router();

const dashboardQuerySchema = z.object({
  kstId: z.string().regex(/^kst[0-9]+$/).optional(),
});

const trendsQuerySchema = dashboardQuerySchema.extend({
  year: z.coerce.number().int().min(1900).max(3000).default(new Date().getFullYear()),
});

router.use(authenticate);
router.get('/summary', validate({ query: dashboardQuerySchema }), requireDashboardAccess, dashboardController.summary);
router.get('/kpi', validate({ query: dashboardQuerySchema }), requireDashboardAccess, dashboardController.kpi);
router.get('/trends', validate({ query: trendsQuerySchema }), requireDashboardAccess, dashboardController.trends);

export { router as dashboardRoutes };
