import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../common/middlewares/auth.middleware';
import { requireSuperAdmin } from '../../common/middlewares/rbac.middleware';
import { validate } from '../../common/middlewares/validate.middleware';
import { auditController } from './audit.controller';

const router = Router();

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  action: z.string().optional(),
  userId: z.string().uuid().optional(),
  kstId: z.string().regex(/^kst[0-9]+$/).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

const idParamSchema = z.object({
  id: z.string().uuid(),
});

router.use(authenticate, requireSuperAdmin);
router.get('/', validate({ query: listQuerySchema }), auditController.list);
router.get('/:id', validate({ params: idParamSchema }), auditController.detail);

export { router as auditRoutes };
